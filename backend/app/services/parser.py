from dataclasses import dataclass
from io import BytesIO
from pathlib import Path

from docx import Document
from pypdf import PdfReader


class ParseError(ValueError):
    pass


@dataclass
class ParseResult:
    text: str
    page_count: int
    kind: str
    warning: str = ""


def _normalize(text: str) -> str:
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    text = text.replace("\u00a0", " ").replace("\u3000", " ").replace("\u200b", "")
    lines = [line.rstrip() for line in text.split("\n")]
    cleaned: list[str] = []
    blank = 0
    for line in lines:
        if not line.strip():
            blank += 1
            if blank <= 1:
                cleaned.append("")
            continue
        blank = 0
        cleaned.append(line)
    return "\n".join(cleaned).strip()


def _decode_txt(content: bytes) -> str:
    for encoding in ("utf-8-sig", "utf-8", "gb18030", "big5"):
        try:
            return content.decode(encoding)
        except UnicodeDecodeError:
            continue
    return content.decode("utf-8", errors="ignore")


def _validate_magic(suffix: str, content: bytes) -> None:
    """在解析前校验文件魔数，避免仅靠扩展名绕过。"""
    if suffix == ".pdf" and b"%PDF-" not in content[:1024]:
        raise ParseError("文件不是有效的 PDF（缺少 PDF 文件头）")
    if suffix == ".docx" and not content.startswith(b"PK\x03\x04"):
        raise ParseError("文件不是有效的 DOCX（ZIP 文件头不正确）")
    if suffix in {".txt", ".md", ".markdown"} and b"\x00" in content[:4096]:
        raise ParseError("文本文件包含二进制内容，请上传正确的 TXT/Markdown")


def parse_document(filename: str, content: bytes) -> ParseResult:
    suffix = Path(filename).suffix.lower()
    if not content:
        raise ParseError("文件内容为空，请重新上传")
    _validate_magic(suffix, content)

    if suffix == ".pdf":
        try:
            reader = PdfReader(BytesIO(content))
        except Exception as exc:  # noqa: BLE001
            raise ParseError("PDF 解析失败，请确认文件未加密或损坏") from exc
        pages = [(page.extract_text() or "") for page in reader.pages]
        text = _normalize("\n\n".join(pages))
        warning = ""
        if len(text) < 80:
            warning = "该 PDF 可能是扫描件，文本层为空。建议上传可复制文本的 PDF 或 DOCX。"
            raise ParseError(warning)
        return ParseResult(text=text, page_count=len(reader.pages), kind="pdf")

    if suffix in {".docx", ".doc"}:
        if suffix == ".doc":
            raise ParseError("暂不支持旧版 .doc，请另存为 .docx 后上传")
        try:
            document = Document(BytesIO(content))
        except Exception as exc:  # noqa: BLE001
            raise ParseError("Word 文档解析失败，请确认文件格式") from exc
        blocks: list[str] = []
        for paragraph in document.paragraphs:
            if paragraph.text.strip():
                blocks.append(paragraph.text.strip())
        for table in document.tables:
            for row in table.rows:
                cells = [cell.text.strip() for cell in row.cells if cell.text.strip()]
                if cells:
                    blocks.append(" | ".join(cells))
        text = _normalize("\n".join(blocks))
        if not text:
            raise ParseError("Word 文档中没有可读取的文字")
        return ParseResult(text=text, page_count=max(1, len(blocks) // 45), kind="docx")

    if suffix in {".txt", ".md", ".markdown"}:
        text = _normalize(_decode_txt(content))
        if not text:
            raise ParseError("文本文件内容为空")
        return ParseResult(text=text, page_count=max(1, len(text) // 1800), kind="text")

    raise ParseError("仅支持 PDF、DOCX、TXT、Markdown 格式的合同文件")
