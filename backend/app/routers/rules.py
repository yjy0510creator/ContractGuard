from fastapi import APIRouter, Query

from ..schemas import RuleOut
from ..services.rules import load_rules

router = APIRouter(prefix="/rules", tags=["rules"])


@router.get("", response_model=list[RuleOut])
def list_rules(language: str = Query(default="zh", pattern="^(zh|en)$")) -> list[RuleOut]:
    return [RuleOut(**rule.to_public()) for rule in load_rules(language)]


@router.get("/stats")
def rule_stats(language: str = Query(default="zh", pattern="^(zh|en)$")) -> dict:
    rules = load_rules(language)
    categories = {}
    for rule in rules:
        item = categories.setdefault(rule.category, {"count": 0, "critical": 0, "high": 0})
        item["count"] += 1
        if rule.severity in {"critical", "high"}:
            item[rule.severity] += 1
    return {
        "total": len(rules),
        "categories": categories,
    }
