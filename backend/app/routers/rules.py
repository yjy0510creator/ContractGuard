from fastapi import APIRouter

from ..schemas import RuleOut
from ..services.rules import load_rules

router = APIRouter(prefix="/rules", tags=["rules"])


@router.get("", response_model=list[RuleOut])
def list_rules() -> list[RuleOut]:
    return [RuleOut(**rule.to_public()) for rule in load_rules()]


@router.get("/stats")
def rule_stats() -> dict:
    rules = load_rules()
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
