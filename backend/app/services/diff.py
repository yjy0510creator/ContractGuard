from difflib import SequenceMatcher
from typing import Any

from ..models import Clause
from .grounding import normalize


def _brief(text: str, limit: int = 260) -> str:
    value = (text or "").strip().replace("\n", " ")
    return value[:limit] + ("…" if len(value) > limit else "")


def align_clauses(baseline: list[Clause], current: list[Clause]) -> dict[str, Any]:
    """条款级语义对齐：不依赖条号，按文本相似度做贪心匹配。

    真实合同的修订经常增删条款、调整顺序，按 index 直接比较会错位；
    这里用 SequenceMatcher 做一对一对齐，输出 added / removed / modified。
    """
    used_base: set[int] = set()
    modified: list[dict[str, Any]] = []
    added: list[dict[str, Any]] = []

    def similarity(old_clause: Clause, new_clause: Clause) -> float:
        return SequenceMatcher(
            None,
            normalize(old_clause.text)[:3000],
            normalize(new_clause.text)[:3000],
        ).ratio()

    for new_clause in current:
        # 第一优先：同名条款（第X条 + 标题）直接对齐，避免整段改写被误判为新增。
        same_heading = next(
            (
                old
                for old in baseline
                if old.id not in used_base
                and normalize(old.heading) == normalize(new_clause.heading)
            ),
            None,
        )
        if same_heading is not None:
            ratio = similarity(same_heading, new_clause)
            old_clause = same_heading
        else:
            best: tuple[float, Clause | None] = (0.0, None)
            for old_clause_candidate in baseline:
                if old_clause_candidate.id in used_base:
                    continue
                ratio_candidate = similarity(old_clause_candidate, new_clause)
                if ratio_candidate > best[0]:
                    best = (ratio_candidate, old_clause_candidate)
            ratio, old_clause = best

        if old_clause is not None and (same_heading is not None or ratio >= 0.55):
            used_base.add(old_clause.id)
            if ratio < 0.995:
                modified.append(
                    {
                        "before_index": old_clause.index,
                        "after_index": new_clause.index,
                        "before_heading": old_clause.heading,
                        "after_heading": new_clause.heading,
                        "similarity": round(ratio, 3),
                        "before": _brief(old_clause.text),
                        "after": _brief(new_clause.text),
                    }
                )
        else:
            added.append(
                {
                    "after_index": new_clause.index,
                    "after_heading": new_clause.heading,
                    "after": _brief(new_clause.text),
                }
            )

    removed = [
        {
            "before_index": clause.index,
            "before_heading": clause.heading,
            "before": _brief(clause.text),
        }
        for clause in baseline
        if clause.id not in used_base
    ]

    return {
        "added": added,
        "removed": removed,
        "modified": modified,
        "summary": {
            "added": len(added),
            "removed": len(removed),
            "modified": len(modified),
            "unchanged": len(current) - len(added) - len(modified),
        },
    }
