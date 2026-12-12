import json
import re
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from typing import Any

from .segmenter import ClauseData

RULES_PATH = Path(__file__).resolve().parent.parent.parent / "data" / "rules.json"
RULES_EN_PATH = Path(__file__).resolve().parent.parent.parent / "data" / "rules_en.json"

SEVERITY_WEIGHT = {"critical": 16, "high": 10, "medium": 5, "low": 2}
SEVERITY_ORDER = {"critical": 0, "high": 1, "medium": 2, "low": 3}

RISK_LEVELS = [
    (80, "low", "低风险"),
    (60, "medium", "中风险"),
    (40, "high", "高风险"),
    (0, "critical", "极高风险"),
]


@dataclass
class Rule:
    id: str
    title: str
    category: str
    severity: str
    description: str
    patterns: list[str]
    absence_patterns: list[str]
    suggestion: str
    negotiation: str
    fallback: str
    legal_basis: str
    tags: list[str]
    contract_types: list[str]

    @property
    def regexes(self) -> list[re.Pattern[str]]:
        return [re.compile(p) for p in self.patterns]

    @property
    def absence_regexes(self) -> list[re.Pattern[str]]:
        return [re.compile(p) for p in self.absence_patterns]

    def to_public(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "title": self.title,
            "category": self.category,
            "severity": self.severity,
            "description": self.description,
            "suggestion": self.suggestion,
            "negotiation": self.negotiation,
            "fallback": self.fallback,
            "legal_basis": self.legal_basis,
            "tags": self.tags,
            "contract_types": self.contract_types,
        }


@dataclass
class RuleHit:
    rule: Rule
    clause: ClauseData
    evidence: str
    confidence: float
    match_count: int = 1


@lru_cache
def load_rules(language: str = "zh") -> list[Rule]:
    path = RULES_EN_PATH if language == "en" else RULES_PATH
    with path.open("r", encoding="utf-8") as file:
        raw = json.load(file)
    return [
        Rule(
            id=item["id"],
            title=item["title"],
            category=item["category"],
            severity=item["severity"],
            description=item["description"],
            patterns=item.get("patterns", []),
            absence_patterns=item.get("absence_patterns", []),
            suggestion=item["suggestion"],
            negotiation=item["negotiation"],
            fallback=item["fallback"],
            legal_basis=item.get("legal_basis", ""),
            tags=item.get("tags", []),
            contract_types=item.get("contract_types", ["*"]),
        )
        for item in raw
    ]


def _snippet(text: str, start: int, end: int, radius: int = 46) -> str:
    left = max(0, start - radius)
    right = min(len(text), end + radius)
    value = text[left:right].replace("\n", " ").strip()
    if left > 0:
        value = "…" + value
    if right < len(text):
        value = value + "…"
    return value


def _find_best_clause(
    clauses: list[ClauseData], regexes: list[re.Pattern[str]]
) -> tuple[ClauseData | None, str, int]:
    best_clause: ClauseData | None = None
    best_evidence = ""
    best_score = 0
    for clause in clauses:
        score = 0
        evidence = ""
        for regex in regexes:
            for match in regex.finditer(clause.raw):
                score += 1
                if not evidence:
                    evidence = _snippet(clause.raw, match.start(), match.end())
        if score > best_score:
            best_clause, best_evidence, best_score = clause, evidence, score
    return best_clause, best_evidence, best_score


def _find_anchor_clause(clauses: list[ClauseData], keywords: tuple[str, ...]) -> ClauseData:
    for keyword in keywords:
        for clause in clauses:
            if keyword in clause.heading or keyword in clause.text:
                return clause
    return clauses[-1]


def scan_rules(
    text: str,
    clauses: list[ClauseData],
    contract_type: str = "其他合同",
    disabled_rules: list[str] | None = None,
    language: str = "zh",
) -> list[RuleHit]:
    disabled = set(disabled_rules or [])
    hits: list[RuleHit] = []

    for rule in load_rules(language):
        if rule.id in disabled:
            continue
        if "*" not in rule.contract_types and contract_type not in rule.contract_types:
            continue

        if rule.absence_patterns:
            found = any(regex.search(text) for regex in rule.absence_regexes)
            if not found:
                anchor = _find_anchor_clause(
                    clauses,
                    (
                        "违约责任",
                        "赔偿",
                        "责任",
                        "争议",
                        "一般条款",
                        "liability",
                        "indemnity",
                        "limitation of liability",
                        "miscellaneous",
                    ),
                )
                evidence = (
                    "No aggregate liability cap or exclusion of consequential loss was found in the contract."
                    if language == "en"
                    else "全文未发现责任限额/赔偿上限安排，存在无上限赔偿敞口。"
                )
                hits.append(
                    RuleHit(
                        rule=rule,
                        clause=anchor,
                        evidence=evidence,
                        confidence=0.88,
                        match_count=0,
                    )
                )
            continue

        clause, evidence, score = _find_best_clause(clauses, rule.regexes)
        if clause is None or score == 0:
            continue
        confidence = min(0.98, 0.82 + 0.03 * score)
        hits.append(
            RuleHit(
                rule=rule,
                clause=clause,
                evidence=evidence,
                confidence=round(confidence, 2),
                match_count=score,
            )
        )

    hits.sort(key=lambda hit: (SEVERITY_ORDER[hit.rule.severity], -hit.confidence))
    return hits


def compute_risk(
    hits: list[RuleHit], risk_appetite: str = "balanced"
) -> tuple[int, str, str]:
    """把风险项折算为 0-100 分，并用最高严重度校正等级。

    评分采用饱和曲线：少量风险平滑扣分，大量风险不会直接归零，
    避免仪表盘出现“5 分”这种失去区分度的结果。
    """
    import math

    multiplier = {"conservative": 1.18, "balanced": 1.0, "aggressive": 0.85}.get(
        risk_appetite, 1.0
    )
    penalty = sum(SEVERITY_WEIGHT.get(hit.rule.severity, 4) for hit in hits) * multiplier
    if not hits:
        return 98, "low", "低风险"

    raw = 100 - 78 * (1 - math.exp(-penalty / 90))
    score = round(raw)

    critical = sum(1 for hit in hits if hit.rule.severity == "critical")
    high = sum(1 for hit in hits if hit.rule.severity == "high")
    medium = sum(1 for hit in hits if hit.rule.severity == "medium")

    if critical >= 2:
        level, label, low, high_bound = "critical", "极高风险", 15, 39
    elif critical == 1 or high >= 3:
        level, label, low, high_bound = "high", "高风险", 40, 59
    elif high >= 1 or medium >= 3:
        level, label, low, high_bound = "medium", "中风险", 60, 79
    else:
        level, label, low, high_bound = "low", "低风险", 80, 98

    score = max(low, min(high_bound, score))
    return score, level, label


def risk_label(level: str) -> str:
    return {
        "low": "低风险",
        "medium": "中风险",
        "high": "高风险",
        "critical": "极高风险",
        "none": "无风险",
    }.get(level, level)
