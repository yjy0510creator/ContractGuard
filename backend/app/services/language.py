import re

CJK_RE = re.compile(r"[\u4e00-\u9fff]")
LATIN_WORD_RE = re.compile(r"[A-Za-z]{2,}")


def detect_language(text: str) -> str:
    """返回 zh 或 en；混合文本按中文条款占比判断。"""
    sample = (text or "")[:8000]
    cjk = len(CJK_RE.findall(sample))
    latin = len(LATIN_WORD_RE.findall(sample))
    if cjk >= 20 and cjk >= latin * 0.8:
        return "zh"
    if latin >= 20 and cjk < latin * 0.5:
        return "en"
    return "zh" if cjk >= latin else "en"
