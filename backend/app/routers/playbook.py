from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..database import get_db
from ..models import Playbook, User
from ..schemas import PlaybookOut, PlaybookUpdate

router = APIRouter(prefix="/playbook", tags=["playbook"])


def _default_playbook(db: Session, user: User) -> Playbook:
    playbook = db.scalar(
        select(Playbook).where(
            Playbook.user_id == user.id, Playbook.is_default.is_(True)
        )
    )
    if playbook is None:
        playbook = Playbook(
            user_id=user.id,
            name="默认审查策略",
            risk_appetite="balanced",
            is_default=True,
            config={
                "risk_appetite": "balanced",
                "liability_cap_multiple": 1.0,
                "max_payment_days": 60,
                "require_mutual_termination": True,
                "require_ip_ownership": True,
                "preferred_jurisdiction": "乙方所在地",
                "blocked_clauses": [],
                "custom_rules": [],
            },
        )
        db.add(playbook)
        db.commit()
        db.refresh(playbook)
    return playbook


@router.get("", response_model=PlaybookOut)
def get_playbook(
    db: Session = Depends(get_db), current_user: User = Depends(get_current_user)
) -> PlaybookOut:
    return PlaybookOut.model_validate(_default_playbook(db, current_user))


@router.put("", response_model=PlaybookOut)
def update_playbook(
    payload: PlaybookUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> PlaybookOut:
    playbook = _default_playbook(db, current_user)
    if payload.name:
        playbook.name = payload.name[:120]
    if payload.risk_appetite:
        playbook.risk_appetite = payload.risk_appetite
    if payload.config is not None:
        config = payload.config.model_dump()
        playbook.config = config
        playbook.risk_appetite = config.get("risk_appetite", playbook.risk_appetite)
    db.commit()
    db.refresh(playbook)
    return PlaybookOut.model_validate(playbook)
