import json
import re
from dataclasses import dataclass
from typing import Any

import httpx

from ..config import settings
from ..models import Clause, Contract, Finding
from .retrieval import BM25Index, verified_quote
from .rules import RuleHit, risk_label
from .segmenter import ClauseData

DISCLAIMER = "以上内容为基于合同文本的 AI 风险提示，不构成正式法律意见；重大交易请由执业律师复核。"
DISCLAIMER_EN = "This is an AI-assisted risk summary based on the contract text, not formal legal advice. Have material transactions reviewed by qualified counsel."


def _heading_without_article(heading: str) -> str:
    return re.sub(r"^第[一二三四五六七八九十百零〇\d]+条\s*", "", heading)


@dataclass
class LLMResult:
    provider: str
    model: str
    summary: str
    overall_advice: str
    details: dict[str, dict[str, Any]]


class MockLLMEnglishMixin:
    def _analyze_en(
        self,
        text: str,
        clauses: list[ClauseData],
        hits: list[RuleHit],
        score: int,
        contract_type: str,
    ) -> LLMResult:
        critical = [hit for hit in hits if hit.rule.severity == "critical"]
        high = [hit for hit in hits if hit.rule.severity == "high"]
        medium = [hit for hit in hits if hit.rule.severity in {"medium", "low"}]
        if critical:
            opening = "do not sign the current version without material revisions"
        elif high:
            opening = "revise the key clauses before signing"
        elif hits:
            opening = "the contract is broadly acceptable, with a few points to confirm"
        else:
            opening = "no high-risk pattern was detected; proceed with standard checks"

        categories: dict[str, int] = {}
        for hit in hits:
            categories[hit.rule.category] = categories.get(hit.rule.category, 0) + 1
        top_categories = sorted(categories.items(), key=lambda item: -item[1])[:3]
        category_text = ", ".join(f"{name} ({count})" for name, count in top_categories)
        summary = (
            f"The contract has {len(clauses)} clauses and {len(hits)} flagged issues: "
            f"{len(critical)} critical, {len(high)} high and {len(medium)} medium/low. "
            f"Overall risk score: {score}/100. "
            f"Risk is concentrated in {category_text or 'general commercial terms'}. "
            f"Conclusion: {opening}."
        )

        priority = ", ".join(f"“{hit.rule.title}”" for hit in hits[:3]) or "none"
        if not hits:
            advice = (
                "No high-risk clause was triggered. Still verify the contracting entity, "
                "fees, payment milestones, invoices and annexes before signing."
            )
        elif not critical and not high:
            advice = (
                f"Only {len(hits)} item(s) remain to be confirmed ({priority}). "
                "Confirm the acceptance criteria and payment mechanics in writing; no full negotiation cycle is needed."
            )
        else:
            advice = (
                f"Negotiation order: handle {priority} first, because they determine the maximum liability exposure "
                "and project cash flow. Then address acceptance, confidentiality and notices. "
                "Use the suggested redlines, and put any oral commitment into a written annex. "
                "If the counterparty refuses to move on both the liability cap and unilateral termination, escalate "
                "to management instead of signing under sales pressure."
            )

        details: dict[str, dict[str, Any]] = {}
        for hit in hits:
            details[hit.rule.id] = {
                "explanation": (
                    f"{hit.rule.description} The clause reads: “{hit.evidence}” "
                    f"In context, this may be interpreted as an unfavourable {hit.rule.category} arrangement."
                ),
                "evidence_quote": hit.evidence,
                "suggestion": hit.rule.suggestion,
                "negotiation": hit.rule.negotiation,
                "fallback": hit.rule.fallback,
                "confidence": hit.confidence,
            }
        return LLMResult(
            provider=self.name,
            model=self.model,
            summary=summary,
            overall_advice=advice,
            details=details,
        )

    def _chat_en(
        self,
        contract: Contract,
        clauses: list[Clause],
        findings: list[Finding],
        question: str,
    ) -> tuple[str, list[dict[str, Any]]]:
        index = BM25Index(clauses)
        relevance = {hit.clause.id: hit.score for hit in index.search(question, top_k=20)}

        def citations_for(items: list[Clause], limit: int = 3) -> list[dict[str, Any]]:
            result = []
            for clause in items[:limit]:
                quote, score, verified = verified_quote(
                    clause.text[:180] + ("…" if len(clause.text) > 180 else ""),
                    clause.text,
                )
                result.append(
                    {
                        "clause_id": clause.id,
                        "clause_index": clause.index,
                        "heading": clause.heading,
                        "quote": quote,
                        "relevance": round(relevance.get(clause.id, 0.0), 3),
                        "verified": verified,
                        "grounding_score": round(score, 3),
                    }
                )
            return result

        def finding_lines(items: list[Finding]) -> str:
            lines = []
            for finding in items:
                clause = next((c for c in clauses if c.id == finding.clause_id), None)
                ref = f"Article {clause.index}" if clause else "the contract"
                lines.append(
                    f"- **{finding.title}** ({finding.severity}, {ref}): {finding.suggestion}"
                )
            return "\n".join(lines)

        lower = question.lower()
        if any(word in lower for word in ("risk", "issue", "sign", "overall", "summary")):
            top = findings[:6]
            if not top:
                answer = "No high-risk clause was triggered. Still verify the parties, fees, payment milestones, invoicing and annexes."
                return answer + "\n\n" + DISCLAIMER_EN, citations_for(
                    [hit.clause for hit in index.search("contract payment fees", top_k=3)]
                )
            answer = (
                f"The overall risk score is **{contract.risk_score}/100**. "
                f"{len(findings)} issue(s) were identified; the most important are:\n\n"
                + finding_lines(top)
                + "\n\nAddress the first three before signing."
            )
            cited = [
                clause
                for finding in top
                if finding.clause_id
                for clause in clauses
                if clause.id == finding.clause_id
            ]
            return answer + "\n\n" + DISCLAIMER_EN, citations_for(cited)

        topics = [
            (("payment", "invoice", "fee", "cash"), ("payment", "invoice", "fee"), "payment"),
            (("liability", "cap", "damages", "indemn"), ("liability", "damages", "indemnity"), "liability"),
            (("ip", "intellectual property", "ownership"), ("intellectual property", "work product"), "IP"),
            (("confidential", "nda", "secret"), ("confidential", "secret"), "confidentiality"),
            (("terminate", "termination", "exit"), ("termination", "terminate"), "termination"),
            (("jurisdiction", "arbitration", "court", "dispute"), ("jurisdiction", "arbitration", "court"), "dispute resolution"),
            (("data", "breach", "privacy"), ("data", "breach", "personal data"), "data protection"),
        ]
        for query_words, clause_words, category in topics:
            if any(word in lower for word in query_words):
                matched = [
                    item
                    for item in findings
                    if item.category.lower() == category.lower()
                ]
                relevant = [hit.clause for hit in index.search(" ".join(clause_words), top_k=3)]
                if matched:
                    answer = f"On **{category}**, the contract has {len(matched)} item(s) to review:\n\n" + finding_lines(matched)
                else:
                    answer = f"The following clauses relate to **{category}**; no high-risk pattern was triggered:"
                if relevant:
                    answer += "\n\n" + "\n\n".join(
                        f"> Article {clause.index} — {clause.heading}\n> {clause.text[:220]}…"
                        for clause in relevant
                    )
                return answer + "\n\n" + DISCLAIMER_EN, citations_for(relevant)

        relevant = [hit.clause for hit in index.search(question, top_k=3)]
        if relevant:
            answer = "I found these clauses:\n\n" + "\n\n".join(
                f"**Article {clause.index} — {clause.heading}**\n> {clause.text[:300]}…"
                for clause in relevant
            )
            return answer + "\n\n" + DISCLAIMER_EN, citations_for(relevant)
        return (
            "I could not find a relevant clause. Ask about risk, payment, liability, IP, confidentiality, termination or jurisdiction."
            + "\n\n"
            + DISCLAIMER_EN,
            [],
        )


class MockLLM(MockLLMEnglishMixin):
    """离线可演示的确定性法律文本生成器。

    规则引擎负责“发现风险”，MockLLM 负责把风险翻译成业务语言、
    修改建议和谈判话术。没有 API Key 也能完整跑通总决赛 Demo。
    """

    name = "mock"
    model = "mock-legal-v1"

    def analyze(
        self,
        text: str,
        clauses: list[ClauseData],
        hits: list[RuleHit],
        score: int,
        level_label: str,
        contract_type: str,
        language: str = "zh",
    ) -> LLMResult:
        if language == "en":
            return self._analyze_en(text, clauses, hits, score, contract_type)
        critical = [hit for hit in hits if hit.rule.severity == "critical"]
        high = [hit for hit in hits if hit.rule.severity == "high"]
        medium = [hit for hit in hits if hit.rule.severity in {"medium", "low"}]
        categories: dict[str, int] = {}
        for hit in hits:
            categories[hit.rule.category] = categories.get(hit.rule.category, 0) + 1
        top_categories = sorted(categories.items(), key=lambda item: -item[1])[:3]
        category_text = "、".join(f"{name}（{count}项）" for name, count in top_categories)

        if critical:
            opening = "不建议按当前版本直接签署"
        elif high:
            opening = "建议完成重点修订后再签署"
        elif hits:
            opening = "整体可控，但仍建议做小幅修订"
        else:
            opening = "未发现明显高风险条款，可按常规流程签署"

        summary = (
            f"本合同共 {len(clauses)} 条，系统识别 {len(hits)} 项风险，"
            f"其中极高风险 {len(critical)} 项、高风险 {len(high)} 项、中低风险 {len(medium)} 项，"
            f"综合风险评分 {score}/100（{level_label}）。"
            f"风险主要集中在{category_text or '合同一般条款'}。结论：{opening}。"
        )

        priority = "、".join(f"“{hit.rule.title}”" for hit in hits[:3]) or "无"
        if not hits:
            advice = "当前文本未触发规则库中的高风险模式，仍建议核对签署主体、金额、发票和附件清单。"
        elif len(hits) <= 2 and not critical:
            advice = (
                f"当前版本仅剩 {len(hits)} 项待确认事项（{priority}）。"
                "建议在签署前与业务负责人逐项确认，并把双方确认的验收口径写入附件；"
                "无需再启动完整谈判流程。"
            )
        elif not critical and not high:
            advice = (
                f"整体风险可控，建议优先确认 {priority} 等执行层条款；"
                "如对方接受系统给出的修订文本，可进入签署流程。"
            )
        else:
            advice = (
                f"建议的谈判顺序：先处理 {priority}，这些条款直接决定最大赔付敞口和项目现金流；"
                "再处理验收、保密、通知等执行层条款。对每一项风险，优先使用系统给出的“修订文本”，"
                "并将对方的口头承诺写入合同附件。若对方在责任上限和单方解除两项上均拒绝让步，"
                "建议升级至管理层决策，不要在销售压力下直接签署。"
            )

        details: dict[str, dict[str, Any]] = {}
        for hit in hits:
            evidence = hit.evidence
            details[hit.rule.id] = {
                "explanation": (
                    f"{hit.rule.description} 本条约定为：“{evidence}” "
                    f"结合合同上下文，该表述可能被对方解释为{hit.rule.category}层面的不利安排。"
                ),
                "evidence_quote": evidence,
                "suggestion": hit.rule.suggestion,
                "negotiation": hit.rule.negotiation,
                "fallback": hit.rule.fallback,
                "confidence": hit.confidence,
            }
        return LLMResult(
            provider=self.name,
            model=self.model,
            summary=summary,
            overall_advice=advice,
            details=details,
        )

    def chat(
        self,
        contract: Contract,
        clauses: list[Clause],
        findings: list[Finding],
        question: str,
    ) -> tuple[str, list[dict[str, Any]]]:
        if (contract.meta or {}).get("language") == "en":
            return self._chat_en(contract, clauses, findings, question)
        query = question.strip()
        index = BM25Index(clauses)
        relevance = {hit.clause.id: hit.score for hit in index.search(query, top_k=20)}

        def citations_for(items: list[Clause], limit: int = 3) -> list[dict[str, Any]]:
            result = []
            for clause in items[:limit]:
                quote, score, verified = verified_quote(
                    clause.text[:180] + ("…" if len(clause.text) > 180 else ""),
                    clause.text,
                )
                result.append(
                    {
                        "clause_id": clause.id,
                        "clause_index": clause.index,
                        "heading": clause.heading,
                        "quote": quote,
                        "relevance": round(relevance.get(clause.id, 0.0), 3),
                        "verified": verified,
                        "grounding_score": round(score, 3),
                    }
                )
            return result

        def related_clauses(keywords: tuple[str, ...], limit: int = 3) -> list[Clause]:
            hits = index.search(" ".join(keywords), top_k=limit + 3)
            result = [hit.clause for hit in hits]
            # “定义”条款通常只是解释术语，不作为风险结论的首要依据
            focused = [clause for clause in result if "定义" not in clause.heading]
            return (focused or result)[:limit]

        def finding_lines(items: list[Finding]) -> str:
            lines = []
            for finding in items:
                clause = next((c for c in clauses if c.id == finding.clause_id), None)
                ref = f"第{clause.index}条" if clause else "全文"
                lines.append(
                    f"- **{finding.title}**（{risk_label(finding.severity)}，{ref}）：{finding.suggestion}"
                )
            return "\n".join(lines)

        if any(word in query for word in ("风险", "问题", "能签", "可以签", "该不该签", "总体", "怎么样")):
            top = findings[:6]
            if not top:
                answer = "当前合同未触发高风险规则。仍建议核对签约主体、金额、付款节点、发票类型和附件清单。"
                return answer + "\n\n" + DISCLAIMER, citations_for(related_clauses(("合同", "金额", "付款")))

            priority_count = sum(
                1 for item in findings if item.severity in {"critical", "high"}
            )
            answer = (
                f"这份合同综合风险评分 **{contract.risk_score}/100**，属于**{risk_label(contract.risk_level)}**。"
                f"共识别 {len(findings)} 项风险，其中 {priority_count} 项需要优先处理。以下是最关键的 {len(top)} 项：\n\n"
                + finding_lines(top)
                + "\n\n建议先修改前三项，再进入签署流程。"
            )
            cited: list[Clause] = []
            seen_ids: set[int] = set()
            for finding in top:
                if not finding.clause_id or finding.clause_id in seen_ids:
                    continue
                clause = next((c for c in clauses if c.id == finding.clause_id), None)
                if clause:
                    cited.append(clause)
                    seen_ids.add(clause.id)
            return answer + "\n\n" + DISCLAIMER, citations_for(cited)

        topics = [
            (("付款", "账期", "回款", "发票"), ("付款", "结算", "验收"), "付款与结算"),
            (("责任", "赔偿", "上限", "赔付"), ("责任", "赔偿", "损失"), "责任限制"),
            (("知识产权", "著作权", "成果", "代码"), ("知识产权", "成果", "著作权"), "知识产权"),
            (("保密", "秘密"), ("保密", "秘密"), "保密"),
            (("解除", "终止", "退出"), ("解除", "终止"), "合同终止"),
            (("违约", "罚金", "违约金"), ("违约", "违约金"), "违约责任"),
            (("数据", "个人信息", "泄露"), ("数据", "个人信息", "泄露"), "数据合规"),
            (("管辖", "仲裁", "法院", "打官司"), ("管辖", "仲裁", "法院"), "争议解决"),
        ]
        for query_words, clause_words, category in topics:
            if any(word in query for word in query_words):
                matched = [item for item in findings if item.category == category]
                relevant = related_clauses(clause_words)
                if matched:
                    answer = f"关于**{category}**，合同中有 {len(matched)} 项需要关注：\n\n" + finding_lines(matched)
                else:
                    answer = f"合同中与**{category}**相关的条款如下，未触发规则库中的高风险模式："
                if relevant:
                    answer += "\n\n原文依据：\n" + "\n".join(
                        f"> 第{clause.index}条 {_heading_without_article(clause.heading)}\n> {clause.text[:220]}…"
                        for clause in relevant
                    )
                return answer + "\n\n" + DISCLAIMER, citations_for(relevant)

        if any(word in query for word in ("改", "建议", "谈判", "话术", "怎么谈", "让步")):
            top = findings[:4]
            answer = "建议按以下顺序谈判，并保留每一次书面确认：\n\n"
            for index, finding in enumerate(top, start=1):
                answer += f"{index}. **{finding.title}**\n   - 修订：{finding.suggestion}\n   - 话术：{finding.negotiation}\n   - 底线：{finding.fallback}\n\n"
            return answer + DISCLAIMER, citations_for(
                [c for c in clauses if c.id in {f.clause_id for f in top}]
            )

        # 兜底：BM25 条款检索（不再用简单关键词计数）
        relevant = [hit.clause for hit in index.search(query, top_k=3)]
        if relevant:
            answer = "我在合同中找到了以下相关条款：\n\n" + "\n\n".join(
                f"**第{clause.index}条 {_heading_without_article(clause.heading)}**\n> {clause.text[:300]}…"
                for clause in relevant
            )
            answer += "\n\n如果你希望，我可以进一步分析这些条款的风险，或给出修改建议。"
            return answer + "\n\n" + DISCLAIMER, citations_for(relevant)

        answer = (
            f"这份合同共 {len(clauses)} 条，综合风险评分 {contract.risk_score}/100。"
            "你可以问我：最危险的条款是什么、付款条件是否合理、知识产权归谁、"
            "对方坚持不让步时怎么谈。"
        )
        return answer + "\n\n" + DISCLAIMER, []


class MaaSLLM:
    """华为云 MaaS（OpenAI 兼容接口）适配器。

    真实调用失败时自动回退到 MockLLM，保证演示不中断。
    """

    name = "maas"

    def __init__(self) -> None:
        self.model = settings.llm_model
        self.fallback = MockLLM()

    def _chat(self, messages: list[dict[str, str]], json_mode: bool = True) -> str:
        url = settings.llm_base_url.rstrip("/") + "/chat/completions"
        payload: dict[str, Any] = {
            "model": self.model,
            "messages": messages,
            "temperature": 0.2,
            "max_tokens": 3000,
        }
        if json_mode:
            payload["response_format"] = {"type": "json_object"}
        headers = {
            "Authorization": f"Bearer {settings.llm_api_key}",
            "Content-Type": "application/json",
        }
        with httpx.Client(timeout=settings.llm_timeout) as client:
            response = client.post(url, json=payload, headers=headers)
            response.raise_for_status()
            data = response.json()
        return data["choices"][0]["message"]["content"]

    @staticmethod
    def _parse_json(content: str) -> dict[str, Any]:
        content = content.strip()
        if content.startswith("```"):
            content = re.sub(r"^```(?:json)?\s*", "", content)
            content = re.sub(r"\s*```$", "", content)
        return json.loads(content)

    def analyze(
        self,
        text: str,
        clauses: list[ClauseData],
        hits: list[RuleHit],
        score: int,
        level_label: str,
        contract_type: str,
        language: str = "zh",
    ) -> LLMResult:
        compact_clauses = [
            {"index": clause.index, "heading": clause.heading, "text": clause.text[:1200]}
            for clause in clauses[:40]
        ]
        payload = {
            "contract_type": contract_type,
            "risk_score": score,
            "risk_level": level_label,
            "clauses": compact_clauses,
            "rule_hits": [
                {
                    "rule_id": hit.rule.id,
                    "title": hit.rule.title,
                    "severity": hit.rule.severity,
                    "category": hit.rule.category,
                    "evidence": hit.evidence,
                }
                for hit in hits
            ],
        }
        if language == "en":
            system = (
                "You are a commercial contract review lawyer for small and medium businesses. "
                "Use only the supplied contract text and rule hits; do not invent facts or statutes. "
                "Return strict JSON with summary, overall_advice, and details keyed by rule_id. "
                "Each detail must include explanation, evidence_quote, suggestion, negotiation, fallback and confidence. "
                "evidence_quote must be copied verbatim from the contract; use an empty string if no quote exists. "
                "Write in professional, specific English."
            )
            user = "Analyze the following contract:\n" + json.dumps(payload, ensure_ascii=False)
        else:
            system = (
                "你是服务中小企业的中国商事合同审查律师。只依据给定合同文本和规则命中结果分析，"
                "不要编造法条或事实。输出严格 JSON，字段为：summary（120字以内总体结论）、"
                "overall_advice（150字以内谈判策略）、details（对象，key 为 rule_id，"
                "value 包含 explanation/evidence_quote/suggestion/negotiation/fallback/confidence）。"
                "evidence_quote 必须逐字摘自合同原文，不得改写；找不到原文时留空字符串。"
                "language 为简体中文，语气专业、具体、可执行。"
            )
            user = "请分析以下合同：\n" + json.dumps(payload, ensure_ascii=False)
        try:
            content = self._chat(
                [{"role": "system", "content": system}, {"role": "user", "content": user}]
            )
            data = self._parse_json(content)
            details = {}
            for hit in hits:
                item = data.get("details", {}).get(hit.rule.id, {})
                details[hit.rule.id] = {
                    "explanation": item.get("explanation") or hit.rule.description,
                    "evidence_quote": item.get("evidence_quote") or hit.evidence,
                    "suggestion": item.get("suggestion") or hit.rule.suggestion,
                    "negotiation": item.get("negotiation") or hit.rule.negotiation,
                    "fallback": item.get("fallback") or hit.rule.fallback,
                    "confidence": float(item.get("confidence", hit.confidence)),
                }
            return LLMResult(
                provider=self.name,
                model=self.model,
                summary=data.get("summary") or "已完成合同风险分析。",
                overall_advice=data.get("overall_advice") or "",
                details=details,
            )
        except Exception:  # noqa: BLE001
            result = self.fallback.analyze(
                text, clauses, hits, score, level_label, contract_type, language
            )
            result.provider = "maas-fallback"
            result.model = self.model
            return result

    def chat(
        self,
        contract: Contract,
        clauses: list[Clause],
        findings: list[Finding],
        question: str,
    ) -> tuple[str, list[dict[str, Any]]]:
        context = [
            {"index": clause.index, "heading": clause.heading, "text": clause.text[:1500]}
            for clause in clauses[:30]
        ]
        english = (contract.meta or {}).get("language") == "en"
        if english:
            system = (
                "You are a contract review assistant. Answer only from the supplied clauses and cite clause numbers. "
                "If the contract is silent, say so explicitly. Return JSON: "
                '{"answer": "markdown answer", "citations": [{"clause_index": 1, "heading": "...", "quote": "..."}]}. '
                "Keep the answer under 300 words and end with a non-legal-advice note."
            )
        else:
            system = (
                "你是合同审查助手。只依据提供的合同条款回答，引用条款编号；"
                "不能确定时明确说“合同中未约定”。输出 JSON："
                '{"answer": "markdown 格式回答", "citations": [{"clause_index": 1, "heading": "...", "quote": "..."}]}。'
                "回答控制在 400 字以内，结尾提醒不构成正式法律意见。"
            )
        user = json.dumps(
            {"question": question, "contract_title": contract.title, "clauses": context},
            ensure_ascii=False,
        )
        try:
            data = self._parse_json(
                self._chat(
                    [{"role": "system", "content": system}, {"role": "user", "content": user}]
                )
            )
            indexer = BM25Index(clauses)
            scores = {hit.clause.id: hit.score for hit in indexer.search(question, top_k=20)}
            citations = []
            for item in data.get("citations", []):
                index = item.get("clause_index")
                clause = next((c for c in clauses if c.index == index), None)
                if clause:
                    quote, score, verified = verified_quote(item.get("quote") or "", clause.text)
                    citations.append(
                        {
                            "clause_id": clause.id,
                            "clause_index": clause.index,
                            "heading": clause.heading,
                            "quote": quote,
                            "relevance": round(scores.get(clause.id, 0.0), 3),
                            "verified": verified,
                            "grounding_score": round(score, 3),
                        }
                    )
            if not citations:
                for hit in indexer.search(question, top_k=3):
                    clause = hit.clause
                    quote, score, verified = verified_quote(clause.text[:180], clause.text)
                    citations.append(
                        {
                            "clause_id": clause.id,
                            "clause_index": clause.index,
                            "heading": clause.heading,
                            "quote": quote,
                            "relevance": round(hit.score, 3),
                            "verified": verified,
                            "grounding_score": round(score, 3),
                        }
                    )
            return data.get("answer", ""), citations
        except Exception:  # noqa: BLE001
            return self.fallback.chat(contract, clauses, findings, question)


def get_llm() -> MockLLM | MaaSLLM:
    if settings.llm_provider.lower() == "maas" and settings.llm_api_key and settings.llm_base_url:
        return MaaSLLM()
    return MockLLM()
