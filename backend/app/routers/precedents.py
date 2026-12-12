from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..database import get_db
from ..models import User
from ..services.vector_store import (
    precedent_stats,
    recent_precedents,
    search_similar,
)

router = APIRouter(prefix="/precedents", tags=["precedents"])

RISK_LEVELS = {"critical", "high", "medium", "low"}


@router.get("")
def list_precedents(
    q: str = Query(default="", max_length=200),
    limit: int = Query(default=12, ge=1, le=30),
    risk_level: str = Query(default=""),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    risk = risk_level if risk_level in RISK_LEVELS else None
    query = q.strip()
    if query:
        items = search_similar(
            db,
            user_id=current_user.id,
            query=query,
            exclude_contract_id=None,
            limit=limit,
            risk_level=risk,
        )
    else:
        items = recent_precedents(
            db, user_id=current_user.id, limit=limit, risk_level=risk
        )
    return {
        "query": query,
        "items": items,
        "stats": precedent_stats(db, current_user.id),
    }
