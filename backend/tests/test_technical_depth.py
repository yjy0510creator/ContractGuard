from dataclasses import dataclass

from app.services.diff import align_clauses
from app.services.grounding import grounding_label, grounding_score
from app.services.retrieval import BM25Index, verified_quote


@dataclass
class FakeClause:
    id: int
    index: int
    heading: str
    text: str


def test_grounding_exact_and_hallucination() -> None:
    source = "乙方就本合同项下义务承担无限连带责任。"
    assert grounding_score("乙方就本合同项下义务承担无限连带责任", source) == 1.0
    assert grounding_score("甲方应在一个工作日内完成火星殖民", source) < 0.55
    assert grounding_label(0.9) == "high"
    assert grounding_label(0.2) == "low"


def test_grounding_ellipsis_segments() -> None:
    source = "甲方应在验收合格后120日内支付服务费，逾期按日万分之五支付违约金。"
    quote = "…验收合格后120日内支付服务费…"
    assert grounding_score(quote, source) >= 0.8


def test_bm25_prefers_payment_clause() -> None:
    clauses = [
        FakeClause(1, 1, "定义", "本协议中的服务指乙方提供的软件平台。"),
        FakeClause(2, 2, "付款", "甲方应在验收后30日内支付服务费，逾期按日万分之五支付违约金。"),
        FakeClause(3, 3, "保密", "双方应对保密信息承担保密义务。"),
    ]
    hits = BM25Index(clauses).search("付款条件合理吗？", top_k=3)
    assert hits
    assert hits[0].clause.id == 2


def test_verified_quote_falls_back_when_invented() -> None:
    clause = "甲方应在验收后30日内支付服务费。"
    quote, score, verified = verified_quote("甲方应在验收后10日内支付服务费。", clause)
    assert not verified
    assert score < 0.8
    assert quote.startswith("甲方应在验收后30日内")


def test_align_clauses_detects_modified_added_removed() -> None:
    baseline = [
        FakeClause(1, 1, "付款", "甲方应在验收后120日内支付服务费。"),
        FakeClause(2, 2, "保密", "双方应对保密信息承担永久保密义务。"),
    ]
    current = [
        FakeClause(3, 1, "付款", "甲方应在验收后30日内支付服务费。"),
        FakeClause(4, 2, "数据", "乙方应在72小时内通知数据安全事件。"),
    ]
    result = align_clauses(baseline, current)  # type: ignore[arg-type]
    assert result["summary"]["modified"] == 1
    assert result["summary"]["added"] == 1
    assert result["summary"]["removed"] == 1
