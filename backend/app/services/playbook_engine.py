import re
from dataclasses import replace
from typing import Any

from .rule_dsl import evaluate as evaluate_dsl
from .rules import Rule, RuleHit
from .segmenter import ClauseData

PAYMENT_RE = re.compile(
    r"(?:验收|支付|付款|账期|结算).{0,24}?(\d{2,3})\s*(?:个)?(?:日|天)"
)
CAP_RE = re.compile(
    r"(?:不超过|上限|限额|最高|限于).{0,40}?(\d{1,3})\s*%"
)
JURISDICTION_RE = re.compile(r"(?:甲方|乙方|被告|合同签订地).{0,8}(?:所在地|住所地)?")


def _payment_days(text: str) -> int | None:
    values = [int(match.group(1)) for match in PAYMENT_RE.finditer(text)]
    return max(values) if values else None


def _cap_percent(text: str) -> int | None:
    values = [int(match.group(1)) for match in CAP_RE.finditer(text)]
    return max(values) if values else None


def _clause_with(clauses: list[ClauseData], pattern: str) -> ClauseData:
    regex = re.compile(pattern)
    for clause in clauses:
        if regex.search(clause.raw):
            return clause
    return next(
        (clause for clause in clauses if any(word in clause.raw for word in ("赔偿", "责任", "违约"))),
        clauses[-1],
    )


def _remove(hits: list[RuleHit], rule_id: str, reason: str, adjustments: list[dict[str, Any]]) -> None:
    before = len(hits)
    hits[:] = [hit for hit in hits if hit.rule.id != rule_id]
    if len(hits) != before:
        adjustments.append({"rule_id": rule_id, "action": "suppressed", "reason": reason})


def _custom_rule(item: dict[str, Any], index: int) -> Rule | None:
    pattern = (item.get("pattern") or "").strip()
    condition = item.get("condition")
    if not pattern and not condition:
        return None
    if pattern:
        try:
            re.compile(pattern)
        except re.error:
            return None
    severity = item.get("severity", "medium")
    if severity not in {"critical", "high", "medium", "low"}:
        severity = "medium"
    return Rule(
        id=f"PLAYBOOK-{index + 1:02d}",
        title=item.get("name") or f"企业自定义规则 {index + 1}",
        category="企业自定义",
        severity=severity,
        description=item.get("description") or "企业自定义审查规则命中。",
        patterns=[pattern] if pattern else [],
        absence_patterns=[],
        suggestion=f"按企业审查标准复核该条款：{item.get('description', '')}",
        negotiation="该条款触发企业自定义规则，建议先确认业务必要性，再与对方协商替代方案。",
        fallback="若对方坚持，至少取得书面确认、补偿安排或管理层审批。",
        legal_basis="企业自定义规则（非法律意见）",
        tags=["企业自定义", "Playbook"],
        contract_types=["*"],
    )


def resolve_contract_type_config(config: dict[str, Any], contract_type: str) -> dict[str, Any]:
    """把合同类型阈值合并到全局 Playbook；类型特定值优先。"""
    overrides = config.get("contract_type_thresholds", {})
    if not isinstance(overrides, dict):
        return config
    specific = overrides.get(contract_type) or overrides.get("*")
    if not isinstance(specific, dict):
        return config
    return {**config, **specific}


def apply_playbook(
    text: str,
    clauses: list[ClauseData],
    hits: list[RuleHit],
    config: dict[str, Any],
    language: str = "zh",
) -> tuple[list[RuleHit], list[dict[str, Any]]]:
    """把企业 Playbook 编译成对规则命中的抑制、降级与自定义规则。

    只对“已有命中”做调整，不凭空增加法律风险；所有调整写入
    contract.meta.playbook_adjustments，便于审计。
    """
    result = list(hits)
    adjustments: list[dict[str, Any]] = []

    # 1) 付款账期：在阈值内的付款条款不报“账期过长”。
    threshold = int(config.get("max_payment_days", 60))
    days = _payment_days(text)
    if days is not None and days <= threshold:
        _remove(result, "R-004", f"付款账期 {days} 天 ≤ 企业阈值 {threshold} 天", adjustments)

    # 2) 赔偿上限：有上限且达到企业倍数时，抑制“缺少上限/上限过低”；
    #    有上限但不足时，生成企业级“上限不足”提示。
    cap_percent = _cap_percent(text)
    required_percent = int(float(config.get("liability_cap_multiple", 1.0)) * 100)
    if cap_percent is not None:
        _remove(result, "R-002", f"合同已有 {cap_percent}% 赔偿上限，不构成“全文缺失”", adjustments)
        if cap_percent >= required_percent:
            _remove(
                result,
                "R-022",
                f"赔偿上限 {cap_percent}% ≥ 企业要求 {required_percent}%",
                adjustments,
            )
        else:
            _remove(result, "R-022", "由企业级上限不足规则替代", adjustments)
            cap_clause = _clause_with(clauses, r"(?:不超过|上限|限额|最高).{0,40}?\d{1,3}\s*%")
            if language == "en":
                cap_rule = Rule(
                    id="PLAYBOOK-CAP",
                    title="Liability cap below policy",
                    category="Liability",
                    severity="high",
                    description=(
                        f"The liability cap is {cap_percent}%, below the policy requirement of {required_percent}%. "
                        "This may leave the customer under-compensated in a major incident."
                    ),
                    patterns=[r"(?:limited\s+to|capped\s+at|shall\s+not\s+exceed).{0,40}?\d{1,3}\s*%"],
                    absence_patterns=[],
                    suggestion=f"Raise the aggregate cap to {required_percent}% of contract value and exclude indirect losses.",
                    negotiation="Frame the cap as protection for both parties; offer a higher cap for data and IP claims.",
                    fallback=f"At minimum, seek {max(50, required_percent // 2)}% of contract value and separate data/IP super-caps.",
                    legal_basis="Enterprise policy; not legal advice.",
                    tags=["Enterprise policy", "Liability cap"],
                    contract_types=["*"],
                )
            else:
                cap_rule = Rule(
                    id="PLAYBOOK-CAP",
                    title="赔偿上限低于企业标准",
                    category="责任限制",
                    severity="high",
                    description=(
                        f"合同赔偿上限为 {cap_percent}%，低于企业要求的 {required_percent}%。"
                        "上限不足会在重大事故中削弱保障。"
                    ),
                    patterns=[r"(?:不超过|上限|限额|最高).{0,40}?\d{1,3}\s*%"],
                    absence_patterns=[],
                    suggestion=f"将累计赔偿上限提高到合同价款的 {required_percent}%，并明确排除间接损失。",
                    negotiation="用“保障能力”沟通：过低的上限会让甲方在事故中无法获得实质赔偿，可接受按风险类型分层设置。",
                    fallback=f"至少争取合同价款 {max(50, required_percent // 2)}% 的上限，并对数据/知识产权单列子限额。",
                    legal_basis="企业自定义规则（非法律意见）",
                    tags=["企业自定义", "责任上限"],
                    contract_types=["*"],
                )
            result.append(RuleHit(rule=cap_rule, clause=cap_clause, evidence=cap_clause.text[:160], confidence=0.93))
            adjustments.append(
                {
                    "rule_id": "PLAYBOOK-CAP",
                    "action": "added",
                    "reason": f"赔偿上限 {cap_percent}% 低于企业要求 {required_percent}%",
                }
            )

    # 3) 对等解除：企业不强制时，把“单方随时解除”降级为提示。
    if not config.get("require_mutual_termination", True):
        for index, hit in enumerate(result):
            if hit.rule.id == "R-003" and hit.rule.severity in {"critical", "high"}:
                result[index] = replace(hit, rule=replace(hit.rule, severity="medium"))
                adjustments.append(
                    {
                        "rule_id": "R-003",
                        "action": "downgraded",
                        "reason": "企业策略不强制对等解除，降级为提示",
                    }
                )

    # 4) 背景 IP：企业允许转让时，抑制“知识产权全部归甲方”的高风险提示。
    if not config.get("require_ip_ownership", True):
        _remove(result, "R-006", "企业策略允许转让定制成果与背景 IP", adjustments)

    # 5) 管辖地：条款符合企业首选管辖地时，不再提示“管辖不利”。
    preferred = str(config.get("preferred_jurisdiction", "")).strip()
    if preferred:
        for hit in list(result):
            if hit.rule.id == "R-009" and preferred in hit.clause.raw:
                _remove(result, "R-009", f"管辖地符合企业首选：{preferred}", adjustments)
                break

    # 6) 企业自定义规则：pattern 为 Python 正则，命中后生成可解释的风险项。
    for index, item in enumerate(config.get("custom_rules", []) or []):
        rule = _custom_rule(item, index)
        if rule is None:
            adjustments.append(
                {
                    "rule_id": f"PLAYBOOK-{index + 1:02d}",
                    "action": "skipped",
                    "reason": "未配置有效 pattern（Python 正则）",
                }
            )
            continue
        condition = item.get("condition")
        regex = re.compile(rule.patterns[0]) if rule.patterns else None
        for clause in clauses:
            match = regex.search(clause.raw) if regex else None
            matched = (
                evaluate_dsl(condition, clause.raw)
                if condition
                else match is not None
            )
            if matched:
                if match:
                    evidence = clause.raw[
                        max(0, match.start() - 30) : match.end() + 40
                    ].replace("\n", " ")
                else:
                    evidence = clause.raw[:200].replace("\n", " ")
                result.append(
                    RuleHit(rule=rule, clause=clause, evidence=evidence.strip(), confidence=0.9)
                )
                adjustments.append(
                    {
                        "rule_id": rule.id,
                        "action": "added",
                        "reason": f"命中企业自定义规则：{rule.title}",
                    }
                )
                break

    return result, adjustments
