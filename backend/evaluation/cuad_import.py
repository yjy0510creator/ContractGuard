"""把 CUAD v1 的 clause-level 标注转换成契约盾评估集。

CUAD 是英文、SEC 公开合同、律师标注的 41 类条款数据集（CC BY 4.0）。
它不是中文中小企业合同，但可以作为英文规则的外部验证集。

用法：
    python evaluation/cuad_import.py CUAD_v1.json --output evaluation/cuad.local.json --limit 100
"""

import argparse
import hashlib
import json
from pathlib import Path

# CUAD 的 41 类条款中，能映射到契约盾 22 条规则的部分。
CATEGORY_TO_RULES = {
    "Unlimited/All Liability": ["R-001", "R-002"],
    "Cap on Liability": ["R-022"],
    "Termination for Convenience": ["R-003"],
    "Payment": ["R-004"],
    "Renewal": ["R-005"],
    "IP Ownership Assignment": ["R-006"],
    "Confidentiality": ["R-007"],
    "Liquidated Damages": ["R-008"],
    "Governing Law": ["R-018"],
    "Jurisdiction": ["R-009"],
    "Data Protection": ["R-010"],
    "Acceptance": ["R-011"],
    "Force Majeure": ["R-012"],
    "Exclusivity": ["R-013"],
    "Price Restrictions": ["R-014"],
    "Indemnification": ["R-015"],
    "Audit Rights": ["R-016"],
    "Assignment": ["R-017"],
    "Post-Termination Services": ["R-019"],
    "Notice": ["R-020"],
    "Subcontracting": ["R-021"],
}


def _question_category(question: str) -> str:
    # CUAD 的 question 形如 "Highlight the parts ... related to ..."; 用关键词兜底。
    for category in CATEGORY_TO_RULES:
        if category.lower() in question.lower():
            return category
    return ""


def convert(data: dict, limit: int = 100) -> list[dict]:
    cases: list[dict] = []
    seen: set[str] = set()
    for entry in data.get("data", []):
        title = entry.get("title", "CUAD contract")
        for paragraph in entry.get("paragraphs", []):
            context = (paragraph.get("context") or "").strip()
            if len(context) < 40:
                continue
            expected: set[str] = set()
            for qa in paragraph.get("qas", []):
                if not qa.get("answers"):
                    continue
                category = _question_category(qa.get("question", ""))
                expected.update(CATEGORY_TO_RULES.get(category, []))
            if not expected:
                continue
            key = hashlib.sha256((title + context).encode("utf-8")).hexdigest()
            if key in seen:
                continue
            seen.add(key)
            cases.append(
                {
                    "id": f"CUAD-{len(cases)+1:04d}",
                    "text": context[:4000],
                    "expected": sorted(expected),
                    "type": "Service Agreement",
                    "language": "en",
                }
            )
            if len(cases) >= limit:
                return cases
    return cases


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("input", type=Path)
    parser.add_argument("--output", type=Path, default=Path("evaluation/cuad.local.json"))
    parser.add_argument("--limit", type=int, default=100)
    args = parser.parse_args()
    data = json.loads(args.input.read_text(encoding="utf-8"))
    cases = convert(data, args.limit)
    args.output.write_text(json.dumps(cases, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"wrote {len(cases)} cases to {args.output}")


if __name__ == "__main__":
    main()
