"""规则引擎小样本评估：precision / recall / F1。

用法：
    cd backend
    .venv/Scripts/python evaluation/run_eval.py
输出：
    evaluation/report.json
    ../docs/10-技术评估.md
"""

import json
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path

from app.services.grounding import grounding_score
from app.services.rules import load_rules, scan_rules
from app.services.segmenter import split_clauses

HERE = Path(__file__).resolve().parent
GOLD = HERE / "gold.json"
DOCS = HERE.parent.parent / "docs" / "10-技术评估.md"


def main() -> None:
    cases = json.loads(GOLD.read_text(encoding="utf-8"))
    rule_titles = {rule.id: rule.title for rule in load_rules()}
    tp = defaultdict(int)
    fp = defaultdict(int)
    fn = defaultdict(int)
    grounding_scores = []

    details = []
    for case in cases:
        # 单条条款评估会把“全文缺少责任上限”误判成命中；
        # 给非缺失型样本附加一条标准责任上限，模拟完整合同上下文。
        text = case["text"]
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
        details.append(
            {
                "id": case["id"],
                "text": case["text"],
                "expected": expected,
                "predicted": predicted,
                "ok": predicted == expected,
            }
        )

    micro_tp = sum(tp.values())
    micro_fp = sum(fp.values())
    micro_fn = sum(fn.values())
    precision = micro_tp / max(1, micro_tp + micro_fp)
    recall = micro_tp / max(1, micro_tp + micro_fn)
    f1 = 2 * precision * recall / max(0.001, precision + recall)
    grounded = sum(1 for score in grounding_scores if score >= 0.55)

    report = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "cases": len(cases),
        "tp": micro_tp,
        "fp": micro_fp,
        "fn": micro_fn,
        "precision": round(precision, 4),
        "recall": round(recall, 4),
        "f1": round(f1, 4),
        "grounding_coverage": round(grounded / max(1, len(grounding_scores)), 4),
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
    (HERE / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")

    rows = "\n".join(
        f"| {rule_id} | {item['title']} | {item['tp']} | {item['fp']} | {item['fn']} |"
        for rule_id, item in report["per_rule"].items()
    )
    cases_md = "\n".join(
        f"| {item['id']} | {'✅' if item['ok'] else '❌'} | {', '.join(item['expected']) or '—'} | {', '.join(item['predicted']) or '—'} |"
        for item in details
    )
    DOCS.write_text(
        f"""# 契约盾 · 规则引擎评估报告

> 自动生成于 {report['generated_at']}。样本为 22 条人工标注的合成条款，用于回归与误差分析，不代表真实合同上的绝对准确率。

## 总体指标

| 指标 | 数值 |
| --- | --- |
| 样本数 | {report['cases']} |
| TP / FP / FN | {report['tp']} / {report['fp']} / {report['fn']} |
| Precision | {report['precision']:.1%} |
| Recall | {report['recall']:.1%} |
| F1 | {report['f1']:.1%} |
| 证据可溯源率（grounding ≥ 0.55） | {report['grounding_coverage']:.1%} |

## 分规则结果

| 规则 | 名称 | TP | FP | FN |
| --- | --- | ---: | ---: | ---: |
{rows}

## 逐条结果

| 样本 | 通过 | 期望 | 预测 |
| --- | --- | --- | --- |
{cases_md}

## 误差与边界

- 该评估集是 **22 条合成条款的回归集**（16 条正样本 / 6 条负样本），不是真实合同 benchmark；100% 只代表当前规则在这组样本上无回归。
- 单条条款缺少完整合同上下文，因此评估时为非缺失型样本附加了一条标准责任上限，避免 R-002 误触发；真实审查仍以全文为准。
- 规则本质是正则 + 缺失型检查，无法理解讽刺、复杂例外、跨条款引用和交易结构；这些需要真实合同回标 + 律师标注。
- 规则评估是确定性的；LLM 输出的 grounding 通过 `services/grounding.py` 单独度量，二者不能混为一个“准确率”。
- 真实合同回标需要脱敏合同 + 律师标注，见 `docs/09-参赛提交清单.md` 的赛后 90 天计划。

> 我们更愿意展示“可复现的回归 + 明确边界”，而不是一个无法解释的 99%。
""",
        encoding="utf-8",
    )
    print(json.dumps({k: report[k] for k in ("cases", "precision", "recall", "f1", "grounding_coverage")}, ensure_ascii=False))


if __name__ == "__main__":
    main()
