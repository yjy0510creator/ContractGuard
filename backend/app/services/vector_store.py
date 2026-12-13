import hashlib
import logging
from typing import Any

from sqlalchemy import delete, func, select, text
from sqlalchemy.orm import Session

from ..models import Clause, ClauseVector, Contract
from .embeddings import cosine, get_embedder
from .retrieval import tokenize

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


def _lexical_overlap(query: str, text: str) -> float:
    q_tokens = set(tokenize(query, expand=True))
    if not q_tokens:
        return 0.0
    t_tokens = set(tokenize(text))
    return len(q_tokens & t_tokens) / len(q_tokens)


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
                "similarity": round(float(mapping.get("similarity", 0.0)), 4),
            }
        )
    return results


def recent_precedents(
    db: Session,
    user_id: int,
    limit: int = 12,
    risk_level: str | None = None,
) -> list[dict[str, Any]]:
    stmt = (
        select(
            ClauseVector.clause_id,
            ClauseVector.contract_id,
            Contract.title.label("contract_title"),
            Contract.risk_score,
            Contract.risk_level,
            Clause.index.label("clause_index"),
            Clause.heading,
            Clause.text,
        )
        .join(Clause, Clause.id == ClauseVector.clause_id)
        .join(Contract, Contract.id == ClauseVector.contract_id)
        .where(ClauseVector.user_id == user_id)
        .order_by(ClauseVector.created_at.desc())
        .limit(limit)
    )
    if risk_level:
        stmt = stmt.where(Contract.risk_level == risk_level)
    return _rows_to_results(db.execute(stmt).all())


def precedent_stats(db: Session, user_id: int) -> dict[str, int]:
    clause_count = db.scalar(
        select(func.count()).select_from(ClauseVector).where(ClauseVector.user_id == user_id)
    ) or 0
    contract_count = db.scalar(
        select(func.count(func.distinct(ClauseVector.contract_id))).where(
            ClauseVector.user_id == user_id
        )
    ) or 0
    high_risk_clauses = db.scalar(
        select(func.count())
        .select_from(ClauseVector)
        .join(Contract, Contract.id == ClauseVector.contract_id)
        .where(
            ClauseVector.user_id == user_id,
            Contract.risk_level.in_(["high", "critical"]),
        )
    ) or 0
    return {
        "clauses": int(clause_count),
        "contracts": int(contract_count),
        "high_risk_clauses": int(high_risk_clauses),
    }


def search_similar(
    db: Session,
    user_id: int,
    query: str,
    exclude_contract_id: int | None = None,
    limit: int = 5,
    risk_level: str | None = None,
) -> list[dict[str, Any]]:
    embedder = get_embedder()
    vector = embedder.embed([query])[0]
    if not any(vector):
        return []
    dialect = db.get_bind().dialect.name
    exclude = exclude_contract_id or -1

    if dialect == "postgresql":
        risk_clause = "AND ct.risk_level = :risk" if risk_level else ""
        sql = text(
            f"""
            SELECT cv.clause_id, cv.contract_id, ct.title AS contract_title,
                   c.index AS clause_index, c.heading, c.text,
                   ct.risk_score, ct.risk_level,
                   1 - (cv.embedding <=> CAST(:vec AS vector)) AS similarity
            FROM clause_vectors cv
            JOIN clauses c ON c.id = cv.clause_id
            JOIN contracts ct ON ct.id = cv.contract_id
            WHERE cv.user_id = :user_id AND cv.contract_id != :exclude
              {risk_clause}
            ORDER BY cv.embedding <=> CAST(:vec AS vector)
            LIMIT :limit
            """
        )
        params = {
            "vec": "[" + ",".join(f"{value:.8f}" for value in vector) + "]",
            "user_id": user_id,
            "exclude": exclude,
            "limit": max(limit * 4, limit),
        }
        if risk_level:
            params["risk"] = risk_level
        rows = db.execute(sql, params).all()
        ranked = []
        for row in rows:
            mapping = dict(row._mapping)
            mapping["similarity"] = min(
                0.99,
                float(mapping["similarity"]) + 0.45 * _lexical_overlap(query, mapping["text"]),
            )
            ranked.append(mapping)
        ranked.sort(key=lambda item: -item["similarity"])
        return _rows_to_results(ranked[:limit])

    stmt = (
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
    )
    if risk_level:
        stmt = stmt.where(Contract.risk_level == risk_level)
    rows = db.execute(stmt).all()
    scored = []
    for row in rows:
        mapping = row._mapping
        score = cosine(vector, mapping["embedding"])
        if score <= 0:
            continue
        hybrid = min(0.99, score + 0.45 * _lexical_overlap(query, mapping["text"]))
        scored.append((hybrid, mapping))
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
