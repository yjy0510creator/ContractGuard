"""规则引擎小样本评估：precision / recall / F1。

用法：
    cd backend
    .venv/Scripts/python evaluation/run_eval.py
输出：
    evaluation/report.json
    ../docs/10-技术评估.md
"""

import json
from pathlib import Path

from app.services.evaluation import evaluate_cases

HERE = Path(__file__).resolve().parent
DOCS = HERE.parent.parent / "docs" / "10-技术评估.md"


def main() -> None:
    report = evaluate_cases()
    (HERE / "report.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    rows = "\n".join(
        f"| {rule_id} | {item['title']} | {item['tp']} | {item['fp']} | {item['fn']} |"
        for rule_id, item in report["per_rule"].items()
    )
    cases_md = "\n".join(
        f"| {item['id']} | {'✅' if item['ok'] else '❌'} | {', '.join(item['expected']) or '—'} | {', '.join(item['predicted']) or '—'} |"
        for item in report["details"]
    )
    DOCS.write_text(
        f"""# 契约盾 · 规则引擎评估报告

> 自动生成于 {report['generated_at']}。样本为 {report['cases']} 条人工标注的合成条款，用于回归与误差分析，不代表真实合同上的绝对准确率。

## 总体指标

| 指标 | 数值 |
| --- | --- |
| 样本数 | {report['cases']}（{report['positive_cases']} 正 / {report['negative_cases']} 负） |
| TP / FP / FN | {report['tp']} / {report['fp']} / {report['fn']} |
| Precision | {report['precision']:.1%}（95% CI {report['confidence_intervals']['precision'][0]:.1%}–{report['confidence_intervals']['precision'][1]:.1%}） |
| Recall | {report['recall']:.1%}（95% CI {report['confidence_intervals']['recall'][0]:.1%}–{report['confidence_intervals']['recall'][1]:.1%}） |
| F1 | {report['f1']:.1%}（95% CI {report['confidence_intervals']['f1'][0]:.1%}–{report['confidence_intervals']['f1'][1]:.1%}） |
| 证据可溯源率（grounding ≥ 0.55） | {report['grounding_coverage']:.1%} |

## 分规则结果

| 规则 | 名称 | TP | FP | FN |
| --- | --- | ---: | ---: | ---: |
{rows}

## 逐条结果

| 样本 | 通过 | 期望 | 预测 |
| --- | --- | --- | --- |
{cases_md}

## 失败归因

- False negative：{report['failure_attribution']['false_negative']}
- False positive：{report['failure_attribution']['false_positive']}
- Mixed：{report['failure_attribution']['mixed']}
- 数据校验：{'通过' if report['dataset_validation']['valid'] else '失败'}

## 误差与边界

- 该评估集是 **{report['cases']} 条合成条款的回归集**（{report['positive_cases']} 正 / {report['negative_cases']} 负），不是真实合同 benchmark；100% 只代表当前规则在这组样本上无回归。
- 单条条款缺少完整合同上下文，因此评估时为非缺失型样本附加了一条标准责任上限，避免 R-002 误触发；真实审查仍以全文为准。
- 规则本质是正则 + 缺失型检查，无法理解讽刺、复杂例外、跨条款引用和交易结构；这些需要真实合同回标 + 律师标注。
- 规则评估是确定性的；LLM 输出的 grounding 通过 `services/grounding.py` 单独度量，二者不能混为一个“准确率”。
- 真实合同回标需要脱敏合同 + 律师标注，见 `docs/09-参赛提交清单.md` 的赛后 90 天计划。

> 我们更愿意展示“可复现的回归 + 明确边界”，而不是一个无法解释的 99%。
""",
        encoding="utf-8",
    )
    print(
        json.dumps(
            {
                key: report[key]
                for key in ("cases", "precision", "recall", "f1", "grounding_coverage")
            },
            ensure_ascii=False,
        )
    )


if __name__ == "__main__":
    main()
