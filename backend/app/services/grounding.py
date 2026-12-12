import re
from difflib import SequenceMatcher

ELLIPSIS = re.compile(r"(?:…|\.{3,}|······|——)")
CLEAN = re.compile(r"[\s，。；：、！？,.;:!?\"'“”‘’（）()《》\[\]【】<>|/\\]+")


def normalize(text: str) -> str:
    return CLEAN.sub("", text or "").lower()


def split_quote(quote: str) -> list[str]:
    parts = [part.strip() for part in ELLIPSIS.split(quote or "")]
    return [part for part in parts if len(normalize(part)) >= 4]


def grounding_score(quote: str, source: str) -> float:
    """衡量模型/规则给出的“原文依据”在合同文本中的可验证程度。

    1) 完整命中：1.0
    2) 带省略号的片段：按字符覆盖率计算
    3) 模糊匹配：SequenceMatcher 作为兜底，但权重降低
    """
    q = normalize(quote)
    s = normalize(source)
    if not q or not s:
        return 0.0
    if q in s:
        return 1.0

    parts = split_quote(quote)
    if parts:
        matched = sum(len(normalize(part)) for part in parts if normalize(part) in s)
        total = sum(len(normalize(part)) for part in parts)
        coverage = matched / max(1, total)
        if coverage > 0:
            return round(min(0.98, coverage), 3)

    ratio = SequenceMatcher(None, q[:600], s[:4000]).ratio()
    return round(min(0.55, ratio * 0.55), 3)


def grounding_label(score: float) -> str:
    if score >= 0.8:
        return "high"
    if score >= 0.55:
        return "medium"
    return "low"
