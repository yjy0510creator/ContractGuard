import logging
import time
from datetime import datetime, timezone
from typing import Any, Callable

from sqlalchemy.orm import Session

from ..models import AnalysisRun, AuditLog, Clause, Contract, Finding, Playbook
from .grounding import grounding_score
from .language import detect_language
from .llm import get_llm
from .playbook_engine import apply_playbook, resolve_contract_type_config
from .rules import SEVERITY_ORDER, compute_risk, risk_label, scan_rules
from .segmenter import guess_contract_type, split_clauses
from .vector_store import index_contract

logger = logging.getLogger("contractguard.analyzer")


def _playbook_config(playbook: Playbook | None) -> dict[str, Any]:
    if playbook is None:
        return {
            "risk_appetite": "balanced",
            "blocked_clauses": [],
            "liability_cap_multiple": 1.0,
            "max_payment_days": 60,
        }
    return playbook.config or {}


def _notify(progress: Callable[..., None] | None, stage: str, value: int, message: str) -> None:
    if progress is None:
        return
    try:
        progress(stage=stage, progress=value, message=message)
    except Exception:  # noqa: BLE001
        # 进度上报失败不应影响审查主流程。
        pass


def analyze_contract(
    db: Session,
    contract: Contract,
    playbook: Playbook | None = None,
    provider: str | None = None,
    llm_override=None,
    progress: Callable[..., None] | None = None,
) -> Contract:
    started = time.perf_counter()
    contract.status = "analyzing"
    contract.findings.clear()
    contract.clauses.clear()
    db.flush()

    text = contract.raw_text or ""
    if len(text.strip()) < 40:
        contract.status = "failed"
        contract.summary = "合同文本过短，无法完成有效审查。"
        db.commit()
        return contract

    language = detect_language(text)
    _notify(
        progress,
        "segmenting",
        18,
        "Segmenting clauses" if language == "en" else "正在切分条款结构",
    )
    segment = split_clauses(text)
    contract_type = contract.contract_type or guess_contract_type(segment.title, text)
    if language == "en" and contract_type in {
        "服务合同",
        "采购合同",
        "开发合同",
        "保密协议",
        "劳动合同",
        "其他合同",
    }:
        contract.contract_type = guess_contract_type(segment.title, text)
        contract_type = contract.contract_type
    if contract_type in {"", "其他合同", "Other"} and segment.title:
        contract.contract_type = guess_contract_type(segment.title, text)

    config = resolve_contract_type_config(
        _playbook_config(playbook), contract.contract_type
    )
    disabled = list(config.get("blocked_clauses", []))
    _notify(progress, "rules", 38, "规则引擎扫描 22 类风险")
    hits = scan_rules(text, segment.clauses, contract.contract_type, disabled, language)
    hits, playbook_adjustments = apply_playbook(
        text, segment.clauses, hits, config, language
    )
    score, level, level_label = compute_risk(hits, config.get("risk_appetite", "balanced"))

    _notify(progress, "llm", 62, "大模型语义复核与解释")
    llm = llm_override or get_llm()
    result = llm.analyze(
        text=text,
        clauses=segment.clauses,
        hits=hits,
        score=score,
        level_label=level_label,
        contract_type=contract.contract_type,
        language=language,
    )

    clause_rows: dict[int, Clause] = {}
    for item in segment.clauses:
        clause = Clause(
            contract_id=contract.id,
            index=item.index,
            heading=item.heading,
            text=item.text,
            risk_level="none",
            risk_count=0,
        )
        db.add(clause)
        clause_rows[item.index] = clause
    db.flush()

    severity_rank: dict[int, int] = {}
    for hit in hits:
        detail = result.details.get(hit.rule.id, {})
        target = clause_rows.get(hit.clause.index)
        evidence_quote = detail.get("evidence_quote") or hit.evidence
        source_text = target.raw if target else text
        # 缺失型规则的“依据”是全文未发现某条款，不对其做字面 grounding 惩罚。
        ground = 1.0 if hit.match_count == 0 else grounding_score(evidence_quote, source_text)
        base_confidence = float(detail.get("confidence", hit.confidence))
        confidence = round(base_confidence * (0.72 + 0.28 * ground), 2) if hit.match_count else base_confidence
        finding = Finding(
            contract_id=contract.id,
            clause_id=target.id if target else None,
            rule_id=hit.rule.id,
            title=hit.rule.title,
            category=hit.rule.category,
            severity=hit.rule.severity,
            description=detail.get("explanation") or hit.rule.description,
            evidence=evidence_quote,
            suggestion=detail.get("suggestion") or hit.rule.suggestion,
            negotiation=detail.get("negotiation") or hit.rule.negotiation,
            fallback=detail.get("fallback") or hit.rule.fallback,
            legal_basis=hit.rule.legal_basis,
            confidence=confidence,
            grounding_score=round(ground, 3),
            source=result.provider,
            status="open",
        )
        db.add(finding)
        if target:
            target.risk_count += 1
            rank = SEVERITY_ORDER.get(hit.rule.severity, 9)
            if rank < severity_rank.get(target.id, 99):
                severity_rank[target.id] = rank
                target.risk_level = hit.rule.severity

    db.flush()
    _notify(progress, "saving", 88, "正在生成风险报告与审查留痕")

    elapsed_ms = int((time.perf_counter() - started) * 1000)
    contract.risk_score = score
    contract.risk_level = level
    contract.summary = result.summary
    contract.overall_advice = result.overall_advice
    contract.provider = result.provider
    contract.model = result.model
    contract.analysis_ms = elapsed_ms
    contract.analyzed_at = datetime.now(timezone.utc)
    contract.status = "completed"
    contract.meta = {
        **(contract.meta or {}),
        "chars": segment.stats["chars"],
        "clauses": segment.stats["clauses"],
        "language": language,
        "parties": segment.parties,
        "detected_title": segment.title,
        "risk_label": level_label,
        "rule_hits": len(hits),
        "playbook_adjustments": playbook_adjustments,
        "playbook": {
            "risk_appetite": config.get("risk_appetite", "balanced"),
            "max_payment_days": config.get("max_payment_days", 60),
            "liability_cap_multiple": config.get("liability_cap_multiple", 1.0),
            "preferred_jurisdiction": config.get("preferred_jurisdiction", ""),
        },
    }

    run = AnalysisRun(
        contract_id=contract.id,
        status="success",
        provider=result.provider,
        model=result.model,
        latency_ms=elapsed_ms,
        input_chars=len(text),
        findings_count=len(hits),
    )
    db.add(run)
    db.add(
        AuditLog(
            user_id=contract.user_id,
            action="contract.analyzed",
            object_type="contract",
            object_id=contract.id,
            detail=f"{len(hits)} findings, score {score}, provider {result.provider}",
        )
    )
    db.commit()
    db.refresh(contract)
    try:
        index_contract(db, contract)
    except Exception:  # noqa: BLE001
        # 向量索引失败不能影响主审查结果；记录日志，允许后续重建。
        logger.exception("clause vector indexing failed for contract %s", contract.id)
    _notify(progress, "completed", 100, "审查完成")
    return contract


def _build_report_en(contract: Contract, findings: list[Finding]) -> str:
    level = {
        "critical": "Critical",
        "high": "High",
        "medium": "Medium",
        "low": "Low",
    }.get(contract.risk_level, contract.risk_level)
    clauses = {clause.id: clause for clause in contract.clauses}
    lines = [
        f"# Contract Risk Review — {contract.title}",
        "",
        f"- Counterparty: {contract.counterparty or 'Not provided'}",
        f"- Contract type: {contract.contract_type}",
        f"- Reviewed at: {contract.analyzed_at:%Y-%m-%d %H:%M} UTC",
        f"- Overall risk score: **{contract.risk_score}/100** ({level})",
        f"- Findings: {len(findings)}",
        f"- Engine: {contract.provider} / {contract.model}",
        "",
        "## 1. Executive summary",
        "",
        contract.summary or "No summary.",
        "",
        contract.overall_advice or "",
        "",
        "## 2. Findings",
        "",
    ]
    for index, finding in enumerate(findings, start=1):
        clause = clauses.get(finding.clause_id or -1)
        location = f"Article {clause.index} — {clause.heading}" if clause else "Entire contract"
        lines.extend(
            [
                f"### {index}. {finding.title}",
                "",
                f"- **Severity**: {finding.severity}",
                f"- **Location**: {location}",
                f"- **Issue**: {finding.description}",
                f"- **Evidence**: {finding.evidence}",
                f"- **Suggested redline**: {finding.suggestion}",
                f"- **Negotiation**: {finding.negotiation}",
                f"- **Fallback**: {finding.fallback}",
                f"- **Legal reference**: {finding.legal_basis or '—'}",
                "",
            ]
        )
    lines.extend(
        [
            "## 3. Pre-signing checklist",
            "",
            "- [ ] Verify the contracting entity and signatory authority",
            "- [ ] Confirm fees, taxes, invoicing and payment milestones",
            "- [ ] Attach the agreed SOW, SLA and annexes",
            "- [ ] Complete redlines for high-risk clauses and keep a version record",
            "- [ ] Have material contracts reviewed by qualified counsel",
            "",
            "> This report is an AI-assisted risk summary, not formal legal advice.",
        ]
    )
    return "\n".join(lines)


def build_report_markdown(contract: Contract) -> str:
    clauses = {clause.id: clause for clause in contract.clauses}
    findings = sorted(
        contract.findings,
        key=lambda item: (
            SEVERITY_ORDER.get(item.severity, 9),
            -item.confidence,
        ),
    )
    if (contract.meta or {}).get("language") == "en":
        return _build_report_en(contract, findings)
    lines = [
        f"# 《{contract.title}》合同风险审查报告",
        "",
        f"- 相对方：{contract.counterparty or '未填写'}",
        f"- 合同类型：{contract.contract_type}",
        f"- 审查时间：{contract.analyzed_at:%Y-%m-%d %H:%M}（UTC）",
        f"- 综合风险评分：**{contract.risk_score}/100**（{risk_label(contract.risk_level)}）",
        f"- 风险项：{len(findings)} 项",
        f"- 审查引擎：{contract.provider} / {contract.model}",
        "",
        "## 一、总体结论",
        "",
        contract.summary or "暂无",
        "",
        contract.overall_advice or "",
        "",
        "## 二、风险清单",
        "",
    ]
    for index, finding in enumerate(findings, start=1):
        clause = clauses.get(finding.clause_id or -1)
        location = f"第{clause.index}条 {clause.heading}" if clause else "全文"
        lines.extend(
            [
                f"### {index}. {finding.title}",
                "",
                f"- **等级**：{risk_label(finding.severity)}",
                f"- **位置**：{location}",
                f"- **风险说明**：{finding.description}",
                f"- **原文依据**：{finding.evidence}",
                f"- **修改建议**：{finding.suggestion}",
                f"- **谈判话术**：{finding.negotiation}",
                f"- **让步底线**：{finding.fallback}",
                f"- **法律参考**：{finding.legal_basis or '—'}",
                "",
            ]
        )
    lines.extend(
        [
            "## 三、签署前检查清单",
            "",
            "- [ ] 核对签约主体名称、统一社会信用代码与盖章主体一致",
            "- [ ] 确认合同金额、税率、发票类型与付款节点",
            "- [ ] 将双方确认的附件、SOW、SLA 作为合同组成部分",
            "- [ ] 对高风险条款完成修订并留存版本记录",
            "- [ ] 重大合同提交执业律师复核",
            "",
            "---",
            "",
            "本报告由契约盾 ContractGuard 生成，仅为风险提示，不构成正式法律意见。",
        ]
    )
    return "\n".join(lines)
