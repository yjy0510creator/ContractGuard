import re
from dataclasses import dataclass, field

from .language import detect_language

HEADING_PATTERNS = [
    re.compile(r"^第[一二三四五六七八九十百零〇\d]+条(?:\s|$|[：:、.])"),
    re.compile(r"^第[一二三四五六七八九十]+部分(?:\s|$|[：:、.])"),
    re.compile(r"^[一二三四五六七八九十]+、"),
    re.compile(r"^（[一二三四五六七八九十]+）"),
    re.compile(r"^\d{1,2}[、.]\s*\S"),
]

TITLE_HINTS = ("合同", "协议", "契约", "订单", "备忘录")
TITLE_HINTS_EN = ("AGREEMENT", "CONTRACT", "NDA", "TERMS", "MEMORANDUM")
PARTY_PATTERN = re.compile(
    r"(?:甲方|乙方|委托方|受托方|采购方|供应方|服务方|客户)[：:]\s*([^\n，,；;]{2,60})"
)
PARTY_PATTERN_EN = re.compile(
    r"(?:Party\s+A|Party\s+B|Client|Customer|Supplier|Provider|Contractor|Company)\s*:\s*([^\n,;]{2,80})",
    re.IGNORECASE,
)


@dataclass
class ClauseData:
    index: int
    heading: str
    text: str
    raw: str


@dataclass
class SegmentResult:
    clauses: list[ClauseData] = field(default_factory=list)
    title: str = ""
    parties: list[str] = field(default_factory=list)
    stats: dict = field(default_factory=dict)


ARTICLE_PATTERN = re.compile(r"^第[一二三四五六七八九十百零〇\d]+条(?:\s|$|[：:、.])")
SECTION_PATTERN = re.compile(r"^第[一二三四五六七八九十]+部分(?:\s|$|[：:、.])")
EN_ARTICLE_PATTERN = re.compile(
    r"^(?:ARTICLE|Article)\s+(?:[IVXLCDM]+|\d+)(?:\s|$|[.:：])"
)
EN_SECTION_PATTERN = re.compile(
    r"^(?:SECTION|Section)\s+\d+(?:\.\d+)*(?:\s|$|[.:：])"
)
EN_NUMBERED_PATTERN = re.compile(r"^\d{1,2}\.\s+[A-Z]")
EN_ALLCAPS_PATTERN = re.compile(r"^[A-Z][A-Z0-9 &/,\-]{3,60}$")


def _is_heading(line: str, allow_numbered: bool = True) -> bool:
    stripped = line.strip()
    if not stripped or len(stripped) > 80:
        return False
    if (
        ARTICLE_PATTERN.match(stripped)
        or SECTION_PATTERN.match(stripped)
        or EN_ARTICLE_PATTERN.match(stripped)
        or EN_SECTION_PATTERN.match(stripped)
        or EN_ALLCAPS_PATTERN.match(stripped)
    ):
        return True
    if not allow_numbered:
        return False
    if EN_NUMBERED_PATTERN.match(stripped):
        return True
    return any(pattern.match(stripped) for pattern in HEADING_PATTERNS[2:])


def _strip_heading_prefix(line: str) -> str:
    stripped = line.strip()
    stripped = re.sub(
        r"^(?:ARTICLE|Article|SECTION|Section)\s+(?:[IVXLCDM]+|\d+(?:\.\d+)*)[.:：]?\s*",
        "",
        stripped,
    )
    stripped = re.sub(r"^\d{1,2}\.\s*", "", stripped)
    return re.sub(r"^第[一二三四五六七八九十百零〇\d]+条\s*", "", stripped)


_CN_DIGITS = {
    "零": 0,
    "〇": 0,
    "一": 1,
    "二": 2,
    "两": 2,
    "三": 3,
    "四": 4,
    "五": 5,
    "六": 6,
    "七": 7,
    "八": 8,
    "九": 9,
}


def article_number(heading: str) -> int | None:
    match = re.match(r"^第([一二三四五六七八九十百零〇\d]+)条", heading.strip())
    if not match:
        return None
    value = match.group(1)
    if value.isdigit():
        return int(value)
    total = 0
    current = 0
    for char in value:
        if char in _CN_DIGITS:
            current = _CN_DIGITS[char]
        elif char == "十":
            total += (current or 1) * 10
            current = 0
        elif char == "百":
            total += (current or 1) * 100
            current = 0
    return total + current


def split_clauses(text: str) -> SegmentResult:
    language = detect_language(text)
    preamble = "Preamble" if language == "en" else "合同首部"
    lines = [line.strip() for line in text.split("\n")]
    article_count = sum(
        1
        for line in lines
        if ARTICLE_PATTERN.match(line) or EN_ARTICLE_PATTERN.match(line)
    )
    allow_numbered = article_count < 2
    clauses: list[ClauseData] = []
    current_heading = preamble
    current_lines: list[str] = []
    index = 0

    def flush() -> None:
        nonlocal index, current_lines, current_heading
        body = "\n".join(line for line in current_lines if line).strip()
        if not body and not clauses:
            current_lines = []
            return
        if not body:
            current_lines = []
            return
        index += 1
        display_heading = current_heading
        if display_heading not in {preamble} and len(display_heading) > 80:
            display_heading = display_heading[:80] + "…"
        article = article_number(display_heading)
        if article is not None:
            clause_index = article
        elif display_heading == preamble and article_count >= 2:
            clause_index = 0
        else:
            clause_index = index
        raw = f"{display_heading}\n{body}" if display_heading else body
        clauses.append(
            ClauseData(index=clause_index, heading=display_heading, text=body, raw=raw)
        )
        current_lines = []

    for line in lines:
        if not line:
            if current_lines and len("\n".join(current_lines)) > 0:
                current_lines.append("")
            continue
        if _is_heading(line, allow_numbered=allow_numbered):
            flush()
            current_heading = line
            continue
        current_lines.append(line)
    flush()

    # 无标题合同：按空行/长度切分，保证每段可读
    if len(clauses) <= 1 and len(text) > 1200:
        clauses = []
        blocks = [block.strip() for block in re.split(r"\n\s*\n", text) if block.strip()]
        buffer: list[str] = []
        size = 0
        index = 0
        for block in blocks:
            buffer.append(block)
            size += len(block)
            if size >= 900:
                index += 1
                body = "\n".join(buffer)
                clauses.append(
                    ClauseData(
                        index=index,
                        heading=f"Section {index}" if language == "en" else f"第 {index} 段",
                        text=body,
                        raw=body,
                    )
                )
                buffer, size = [], 0
        if buffer:
            index += 1
            body = "\n".join(buffer)
            clauses.append(
                ClauseData(
                    index=index,
                    heading=f"Section {index}" if language == "en" else f"第 {index} 段",
                    text=body,
                    raw=body,
                )
            )

    if not clauses:
        clauses = [
            ClauseData(
                index=1,
                heading="Contract body" if language == "en" else "合同正文",
                text=text,
                raw=text,
            )
        ]

    # 标题：优先取前 8 行中带“合同/协议/AGREEMENT/CONTRACT”的短行
    title = ""
    head_lines = [line.strip() for line in lines[:8] if line.strip()]
    hints = TITLE_HINTS_EN if language == "en" else TITLE_HINTS
    for line in head_lines:
        if 4 <= len(line) <= 80 and any(hint.lower() in line.lower() for hint in hints):
            title = line
            break

    parties = []
    for match in PARTY_PATTERN.finditer(text[:4000]):
        value = match.group(1).strip()
        if value and value not in parties:
            parties.append(value)
    if language == "en":
        for match in PARTY_PATTERN_EN.finditer(text[:4000]):
            value = match.group(1).strip()
            if value and value not in parties:
                parties.append(value)

    total_chars = len(text)
    return SegmentResult(
        clauses=clauses,
        title=title,
        parties=parties,
        stats={
            "chars": total_chars,
            "clauses": len(clauses),
            "lines": len([line for line in lines if line]),
            "language": language,
        },
    )


def guess_contract_type(title: str, text: str) -> str:
    probe = f"{title}\n{text[:1500]}"
    if detect_language(probe) == "en":
        en_mapping = [
            ("non-disclosure", "NDA"),
            ("confidential", "NDA"),
            ("employment", "Employment Agreement"),
            ("lease", "Lease Agreement"),
            ("purchase", "Purchase Agreement"),
            ("supply", "Supply Agreement"),
            ("service", "Service Agreement"),
            ("development", "Development Agreement"),
            ("consulting", "Consulting Agreement"),
            ("license", "License Agreement"),
            ("reseller", "Reseller Agreement"),
            ("agreement", "Service Agreement"),
        ]
        for keyword, label in en_mapping:
            if keyword in probe.lower():
                return label
        return "Other"
    mapping = [
        ("保密", "保密协议"),
        ("劳动", "劳动合同"),
        ("租赁", "租赁合同"),
        ("采购", "采购合同"),
        ("销售", "销售合同"),
        ("服务", "服务合同"),
        ("开发", "开发合同"),
        ("外包", "外包合同"),
        ("代理", "代理合同"),
        ("合作", "合作协议"),
        ("股权", "股权协议"),
        ("借款", "借款合同"),
    ]
    for keyword, label in mapping:
        if keyword in probe:
            return label
    return "其他合同"
