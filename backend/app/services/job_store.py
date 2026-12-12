import uuid
from datetime import datetime, timezone
from typing import Any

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
    return cache.get_json(_key(job_id))
