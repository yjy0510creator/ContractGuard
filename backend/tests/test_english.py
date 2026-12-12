from app.services.language import detect_language
from app.services.llm import MockLLM
from app.services.rules import scan_rules
from app.services.segmenter import split_clauses

TEXT = """MUTUAL NON-DISCLOSURE AGREEMENT

1. Confidentiality
The Receiving Party shall keep all confidential information secret.

2. Liability
The Receiving Party shall have unlimited liability for all losses.

3. Term
This Agreement automatically renews for successive one-year periods unless notice is given.
"""


def test_detect_language_and_english_segmentation() -> None:
    assert detect_language(TEXT) == "en"
    segment = split_clauses(TEXT)
    assert len(segment.clauses) >= 3
    assert segment.clauses[0].heading.startswith("1.")
    assert "NON-DISCLOSURE" in segment.title


def test_english_rule_pack_detects_core_clauses() -> None:
    segment = split_clauses(TEXT)
    hits = scan_rules(TEXT, segment.clauses, "NDA", language="en")
    ids = {hit.rule.id for hit in hits}
    assert "R-001" in ids
    assert "R-005" in ids
    assert all(hit.rule.title.isascii() for hit in hits)


def test_mock_llm_outputs_english_for_english_contract() -> None:
    segment = split_clauses(TEXT)
    hits = scan_rules(TEXT, segment.clauses, "NDA", language="en")
    result = MockLLM().analyze(TEXT, segment.clauses, hits, 40, "High", "NDA", language="en")
    assert "flagged issues" in result.summary
    assert result.overall_advice
    assert all("责任" not in detail["explanation"] for detail in result.details.values())
