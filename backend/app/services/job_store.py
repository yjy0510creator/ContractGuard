import uuid
from datetime import datetime, timezone
from typing import Any

from ..database import SessionLocal
from ..models import AnalysisJob
from .cache import cache

JOB_TTL = 3600


def _key(job_id: str) -> str:
    return f"analysis-job:{job_id}"


def create_job(contract_id: int, user_id: int) -> str:
    job_id = uuid.uuid4().hex[:16]
    state = {
        "job_id": job_id,
        "contract_id": contract_id,
        "user_id": user_id,
        "status": "queued",
        "stage": "queued",
        "progress": 0,
        "message": "已进入审查队列",
        "error": "",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    cache.set_json(_key(job_id), state, ttl=JOB_TTL)
    return job_id


def update_job(job_id: str, **fields: Any) -> dict[str, Any] | None:
    state = cache.get_json(_key(job_id))
    if state is None:
        return None
    state.update(fields)
    state["updated_at"] = datetime.now(timezone.utc).isoformat()
    cache.set_json(_key(job_id), state, ttl=JOB_TTL)
    return state


def get_job(job_id: str) -> dict[str, Any] | None:
    state = cache.get_json(_key(job_id))
    if state is not None:
        return state
    # 进程重启后内存缓存丢失，从持久化任务表恢复。
    with SessionLocal() as db:
        row = db.get(AnalysisJob, job_id)
        if row is None:
            return None
        return {
            "job_id": row.id,
            "contract_id": row.contract_id,
            "user_id": row.user_id,
            "status": row.status,
            "stage": row.stage,
            "progress": row.progress,
            "message": row.message,
            "error": row.error,
            "created_at": row.created_at.isoformat() if row.created_at else "",
            "updated_at": row.updated_at.isoformat() if row.updated_at else "",
            "attempts": row.attempts,
        }
