from sqlalchemy import select

from ..database import SessionLocal
from ..models import Contract, Playbook
from .analyzer import analyze_contract
from .cache import cache
from .job_store import update_job


def _resolve_playbook(db, user_id: int, playbook_id: int | None) -> Playbook | None:
    if playbook_id:
        playbook = db.get(Playbook, playbook_id)
        if playbook is not None and playbook.user_id == user_id:
            return playbook
    return db.scalar(
        select(Playbook).where(
            Playbook.user_id == user_id, Playbook.is_default.is_(True)
        )
    )


def run_analysis_job(
    contract_id: int, user_id: int, job_id: str, playbook_id: int | None = None
) -> None:
    """执行一次审查。异常向上抛给队列，由 worker 决定重试 / 失败。"""
    update_job(
        job_id,
        status="running",
        stage="segmenting",
        progress=12,
        message="开始审查",
        error="",
    )
    try:
        with SessionLocal() as db:
            contract = db.get(Contract, contract_id)
            if contract is None:
                raise RuntimeError("合同不存在")
            playbook = _resolve_playbook(db, user_id, playbook_id)
            analyze_contract(
                db,
                contract,
                playbook,
                progress=lambda **kwargs: update_job(job_id, **kwargs),
            )
            cache.delete(f"dashboard:{user_id}")
            update_job(
                job_id,
                status="completed",
                stage="completed",
                progress=100,
                message="审查完成",
                error="",
                risk_score=contract.risk_score,
                finding_count=len(contract.findings),
            )
    except Exception as exc:  # noqa: BLE001
        with SessionLocal() as db:
            contract = db.get(Contract, contract_id)
            if contract is not None:
                contract.status = "failed"
                contract.summary = f"分析失败：{exc}"
                db.commit()
        update_job(
            job_id,
            status="failed",
            stage="failed",
            progress=100,
            error=str(exc),
            message="审查失败",
        )
        raise
