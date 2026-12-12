import hashlib
import logging
from typing import Any

from sqlalchemy import delete, select, text
from sqlalchemy.orm import Session

from ..models import Clause, ClauseVector, Contract
from .embeddings import cosine, get_embedder

logger = logging.getLogger("contractguard.vector")


def _hash(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def index_contract(db: Session, contract: Contract) -> int:
    """为一份合同的所有条款建立向量索引；重复审查会先清理旧索引。"""
    clauses = list(
        db.scalars(
            select(Clause).where(Clause.contract_id == contract.id).order_by(Clause.index)
        ).all()
    )
    if not clauses:
        return 0
    db.execute(delete(ClauseVector).where(ClauseVector.contract_id == contract.id))
    embedder = get_embedder()
    vectors = embedder.embed([f"{clause.heading}\n{clause.text}" for clause in clauses])
    if vectors and len(vectors[0]) != embedder.dim:
        raise ValueError(
            f"embedding 维度不匹配：模型输出 {len(vectors[0])}，配置为 {embedder.dim}"
        )
    for clause, vector in zip(clauses, vectors):
        db.add(
            ClauseVector(
                user_id=contract.user_id,
                contract_id=contract.id,
                clause_id=clause.id,
                content_hash=_hash(clause.text),
                model=embedder.name,
                dim=len(vector),
                embedding=vector,
            )
        )
    db.commit()
    return len(clauses)


def _rows_to_results(rows) -> list[dict[str, Any]]:
    results = []
    for row in rows:
        mapping = row._mapping if hasattr(row, "_mapping") else row
        results.append(
            {
                "clause_id": mapping["clause_id"],
                "contract_id": mapping["contract_id"],
                "contract_title": mapping["contract_title"],
                "clause_index": mapping["clause_index"],
                "heading": mapping["heading"],
                "text": mapping["text"][:320] + ("…" if len(mapping["text"]) > 320 else ""),
                "risk_score": mapping["risk_score"],
                "risk_level": mapping["risk_level"],
                "similarity": round(float(mapping["similarity"]), 4),
            }
        )
    return results


def search_similar(
    db: Session,
    user_id: int,
    query: str,
    exclude_contract_id: int | None = None,
    limit: int = 5,
) -> list[dict[str, Any]]:
    embedder = get_embedder()
    vector = embedder.embed([query])[0]
    if not any(vector):
        return []
    dialect = db.get_bind().dialect.name
    exclude = exclude_contract_id or -1

    if dialect == "postgresql":
        sql = text(
            """
            SELECT cv.clause_id, cv.contract_id, ct.title AS contract_title,
                   c.index AS clause_index, c.heading, c.text,
                   ct.risk_score, ct.risk_level,
                   1 - (cv.embedding <=> CAST(:vec AS vector)) AS similarity
            FROM clause_vectors cv
            JOIN clauses c ON c.id = cv.clause_id
            JOIN contracts ct ON ct.id = cv.contract_id
            WHERE cv.user_id = :user_id AND cv.contract_id != :exclude
            ORDER BY cv.embedding <=> CAST(:vec AS vector)
            LIMIT :limit
            """
        )
        rows = db.execute(
            sql,
            {
                "vec": "[" + ",".join(f"{value:.8f}" for value in vector) + "]",
                "user_id": user_id,
                "exclude": exclude,
                "limit": limit,
            },
        ).all()
        return _rows_to_results(rows)

    rows = db.execute(
        select(
            ClauseVector.clause_id,
            ClauseVector.contract_id,
            ClauseVector.embedding,
            Contract.title.label("contract_title"),
            Contract.risk_score,
            Contract.risk_level,
            Clause.index.label("clause_index"),
            Clause.heading,
            Clause.text,
        )
        .join(Clause, Clause.id == ClauseVector.clause_id)
        .join(Contract, Contract.id == ClauseVector.contract_id)
        .where(ClauseVector.user_id == user_id, ClauseVector.contract_id != exclude)
    ).all()
    scored = []
    for row in rows:
        mapping = row._mapping
        score = cosine(vector, mapping["embedding"])
        if score > 0:
            scored.append((score, mapping))
    scored.sort(key=lambda item: -item[0])
    return _rows_to_results(
        [
            {
                "clause_id": mapping["clause_id"],
                "contract_id": mapping["contract_id"],
                "contract_title": mapping["contract_title"],
                "clause_index": mapping["clause_index"],
                "heading": mapping["heading"],
                "text": mapping["text"],
                "risk_score": mapping["risk_score"],
                "risk_level": mapping["risk_level"],
                "similarity": score,
            }
            for score, mapping in scored[:limit]
        ]
    )
