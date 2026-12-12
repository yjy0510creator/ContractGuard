from app.services.embeddings import MockEmbedder, cosine


def test_mock_embedder_is_deterministic_and_normalized() -> None:
    embedder = MockEmbedder()
    first = embedder.embed(["乙方承担无限连带责任"])[0]
    second = embedder.embed(["乙方承担无限连带责任"])[0]
    assert len(first) == embedder.dim
    assert first == second
    assert abs(sum(value * value for value in first) - 1.0) < 1e-4


def test_similar_clauses_have_higher_cosine_than_unrelated() -> None:
    embedder = MockEmbedder()
    query, similar, unrelated = embedder.embed(
        [
            "乙方承担无限连带责任，赔偿一切损失",
            "乙方就本合同项下义务承担无限连带责任",
            "双方应每月组织一次产品培训",
        ]
    )
    assert cosine(query, similar) > cosine(query, unrelated)
    assert cosine(query, similar) > 0.35
