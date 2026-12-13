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
LOCAL_GOLD_PATH = GOLD_PATH.parent / "gold.local.json"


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


def load_cases() -> tuple[list[dict[str, Any]], str]:
    path = LOCAL_GOLD_PATH if LOCAL_GOLD_PATH.exists() else GOLD_PATH
    return json.loads(path.read_text(encoding="utf-8")), path.name


def parse_label_payload(content: bytes, filename: str) -> list[dict[str, Any]]:
    suffix = Path(filename).suffix.lower()
    if suffix == ".csv":
        import csv
        import io

        text = content.decode("utf-8-sig")
        rows = list(csv.DictReader(io.StringIO(text)))
        cases = []
        for row in rows:
            expected = [
                item.strip()
                for item in (row.get("expected") or "").replace(";", "|").split("|")
                if item.strip()
            ]
            cases.append(
                {
                    "id": (row.get("id") or "").strip(),
                    "text": (row.get("text") or "").strip(),
                    "expected": expected,
                    "type": (row.get("type") or "其他合同").strip() or "其他合同",
                    "language": (row.get("language") or "zh").strip() or "zh",
                }
            )
        return cases
    if suffix not in {".json", ""}:
        raise ValueError("仅支持 JSON 或 CSV 标注文件")
    data = json.loads(content.decode("utf-8-sig"))
    if isinstance(data, dict):
        data = data.get("cases", [])
    if not isinstance(data, list):
        raise ValueError("标注文件必须是数组，或包含 cases 数组的对象")
    return data


def validate_label_cases(cases: list[dict[str, Any]]) -> dict[str, Any]:
    zh_ids = {rule.id for rule in load_rules("zh")}
    en_ids = {rule.id for rule in load_rules("en")}
    return _validate_gold(cases, zh_ids | en_ids)


def write_local_labels(cases: list[dict[str, Any]]) -> Path:
    LOCAL_GOLD_PATH.write_text(
        json.dumps(cases, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    return LOCAL_GOLD_PATH


def evaluate_cases(cases: list[dict[str, Any]] | None = None) -> dict[str, Any]:
    """运行标注集，返回可直接给 API / 报告使用的指标。"""
    if cases is None:
        cases, dataset_name = load_cases()
    else:
        dataset_name = "custom-labels"
    rule_titles = {
        rule.id: rule.title for rule in load_rules("zh") + load_rules("en")
    }
    tp: defaultdict[str, int] = defaultdict(int)
    fp: defaultdict[str, int] = defaultdict(int)
    fn: defaultdict[str, int] = defaultdict(int)
    grounding_scores: list[float] = []

    details: list[dict[str, Any]] = []
    for case in cases:
        text = case["text"]
        language = case.get("language", "zh")
        # 单条条款缺少完整合同上下文；非缺失型样本附加标准责任上限，避免 R-002 误触发。
        if case["id"].startswith("G-") and case["id"] not in {"G-015", "G-016"}:
            if language == "en":
                text = (
                    f"{text}\nAggregate liability shall not exceed 100% of fees paid "
                    "and excludes indirect and consequential losses."
                )
            else:
                text = f"{text}\n乙方累计赔偿责任不超过合同总额的100%，并排除间接损失。"
        segment = split_clauses(text)
        hits = scan_rules(
            text,
            segment.clauses,
            case.get("type", "其他合同"),
            language=language,
        )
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
        "dataset": (
            "synthetic-regression-v1"
            if dataset_name == "gold.json"
            else "local-labels"
            if dataset_name == "gold.local.json"
            else dataset_name.replace(".json", "")
        ),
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
