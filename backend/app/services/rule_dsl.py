"""可审计的小型规则 DSL。

支持：
    {"regex": "..."}
    {"absent": "..."}
    {"threshold": {"field": "payment_days", "op": ">=", "value": 60}}
    {"all": [ ... ]}
    {"any": [ ... ]}
    {"not": { ... }}

用于企业自定义规则与后续把 22 条规则从纯正则迁移到可组合条件。
"""

import re
from typing import Any


def evaluate(condition: dict[str, Any], text: str, facts: dict[str, Any] | None = None) -> bool:
    facts = facts or {}
    if "all" in condition:
        return all(evaluate(item, text, facts) for item in condition["all"])
    if "any" in condition:
        return any(evaluate(item, text, facts) for item in condition["any"])
    if "not" in condition:
        return not evaluate(condition["not"], text, facts)
    if "regex" in condition:
        return re.search(str(condition["regex"]), text) is not None
    if "absent" in condition:
        return re.search(str(condition["absent"]), text) is None
    if "threshold" in condition:
        spec = condition["threshold"]
        value = facts.get(spec.get("field"))
        if value is None:
            return False
        target = spec.get("value", 0)
        op = spec.get("op", ">=")
        return {
            ">": value > target,
            ">=": value >= target,
            "<": value < target,
            "<=": value <= target,
            "==": value == target,
        }.get(op, False)
    return False
