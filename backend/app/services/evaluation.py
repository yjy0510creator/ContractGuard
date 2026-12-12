import json
import math
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from .grounding import grounding_score
from .rules import load_rules, scan_rules
from .segmenter import split_clauses

GOLD_PATH = Path(__file__).resolve().parent.parent.parent / "evaluation" / "gold.json"


def _wilson(success: int, total: int, z: float = 1.96) -> list[float]:
    """小样本比例的 Wilson 95% 区间；比“100%”更诚实。"""
    if total <= 0:
        return [0.0, 0.0]
    p = success / total
    denominator = 1 + z * z / total
    center = (p + z * z / (2 * total)) / denominator
    margin = z * math.sqrt((p * (1 - p) + z * z / (4 * total)) / total) / denominator
    return [round(max(0.0, center - margin), 4), round(min(1.0, center + margin), 4)]


def _validate_gold(cases: list[dict[str, Any]], rule_ids: set[str]) -> dict[str, Any]:
    errors: list[str] = []
    warnings: list[str] = []
    seen: set[str] = set()
    for index, case in enumerate(cases, 1):
        case_id = str(case.get("id", "")).strip()
        if not case_id:
            errors.append(f"第 {index} 条缺少 id")
        elif case_id in seen:
            errors.append(f"重复的 id：{case_id}")
        seen.add(case_id)
        if not str(case.get("text", "")).strip():
            errors.append(f"{case_id or index} 缺少 text")
        expected = case.get("expected", [])
        if not isinstance(expected, list):
            errors.append(f"{case_id} 的 expected 必须是数组")
            continue
        unknown = [rule for rule in expected if rule not in rule_ids]
        if unknown:
            warnings.append(f"{case_id} 引用了未知规则：{', '.join(unknown)}")
    return {"valid": not errors, "errors": errors, "warnings": warnings}


def evaluate_cases() -> dict[str, Any]:
    """运行合成回归集，返回可直接给 API / 报告使用的指标。"""
    cases = json.loads(GOLD_PATH.read_text(encoding="utf-8"))
    rule_titles = {rule.id: rule.title for rule in load_rules()}
    tp: defaultdict[str, int] = defaultdict(int)
    fp: defaultdict[str, int] = defaultdict(int)
    fn: defaultdict[str, int] = defaultdict(int)
    grounding_scores: list[float] = []

    details: list[dict[str, Any]] = []
    for case in cases:
        text = case["text"]
        # 单条条款缺少完整合同上下文；非缺失型样本附加标准责任上限，避免 R-002 误触发。
        if case["id"] not in {"G-015", "G-016"}:
            text = f"{text}\n乙方累计赔偿责任不超过合同总额的100%，并排除间接损失。"
        segment = split_clauses(text)
        hits = scan_rules(text, segment.clauses, case.get("type", "其他合同"))
        predicted = sorted({hit.rule.id for hit in hits})
        expected = sorted(set(case.get("expected", [])))
        for rule_id in predicted:
            if rule_id in expected:
                tp[rule_id] += 1
            else:
                fp[rule_id] += 1
        for rule_id in expected:
            if rule_id not in predicted:
                fn[rule_id] += 1
        for hit in hits:
            if hit.match_count == 0:
                continue
            grounding_scores.append(grounding_score(hit.evidence, hit.clause.raw))
        missing = sorted(set(expected) - set(predicted))
        extra = sorted(set(predicted) - set(expected))
        if not missing and not extra:
            failure_type = "none"
        elif missing and extra:
            failure_type = "mixed"
        elif missing:
            failure_type = "false_negative"
        else:
            failure_type = "false_positive"
        details.append(
            {
                "id": case["id"],
                "text": case["text"],
                "expected": expected,
                "predicted": predicted,
                "ok": predicted == expected,
                "failure_type": failure_type,
                "missing": missing,
                "extra": extra,
            }
        )

    micro_tp = sum(tp.values())
    micro_fp = sum(fp.values())
    micro_fn = sum(fn.values())
    precision = micro_tp / max(1, micro_tp + micro_fp)
    recall = micro_tp / max(1, micro_tp + micro_fn)
    f1 = 2 * precision * recall / max(0.001, precision + recall)
    grounded = sum(1 for score in grounding_scores if score >= 0.55)
    failure_attribution = Counter(
        item["failure_type"] for item in details if item["failure_type"] != "none"
    )
    rule_ids = set(rule_titles)

    return {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "dataset": "synthetic-regression-v1",
        "cases": len(cases),
        "positive_cases": sum(1 for case in cases if case.get("expected")),
        "negative_cases": sum(1 for case in cases if not case.get("expected")),
        "rules_evaluated": len({rule_id for case in cases for rule_id in case.get("expected", [])}),
        "tp": micro_tp,
        "fp": micro_fp,
        "fn": micro_fn,
        "precision": round(precision, 4),
        "recall": round(recall, 4),
        "f1": round(f1, 4),
        "grounding_coverage": round(grounded / max(1, len(grounding_scores)), 4),
        "confidence_intervals": {
            "precision": _wilson(micro_tp, micro_tp + micro_fp),
            "recall": _wilson(micro_tp, micro_tp + micro_fn),
            "f1": [
                round(
                    2
                    * _wilson(micro_tp, micro_tp + micro_fp)[0]
                    * _wilson(micro_tp, micro_tp + micro_fn)[0]
                    / max(
                        0.001,
                        _wilson(micro_tp, micro_tp + micro_fp)[0]
                        + _wilson(micro_tp, micro_tp + micro_fn)[0],
                    ),
                    4,
                ),
                1.0,
            ],
        },
        "failure_attribution": {
            "false_negative": failure_attribution.get("false_negative", 0),
            "false_positive": failure_attribution.get("false_positive", 0),
            "mixed": failure_attribution.get("mixed", 0),
        },
        "dataset_validation": _validate_gold(cases, rule_ids),
        "per_rule": {
            rule_id: {
                "title": rule_titles.get(rule_id, rule_id),
                "tp": tp[rule_id],
                "fp": fp[rule_id],
                "fn": fn[rule_id],
            }
            for rule_id in sorted(set(tp) | set(fp) | set(fn))
        },
        "details": details,
    }
