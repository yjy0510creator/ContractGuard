"""ARQ worker（Redis 队列，多副本推荐）。

启动：
    python -m arq app.worker.WorkerSettings
"""

import asyncio
from datetime import datetime, timezone

from arq.connections import RedisSettings

from .config import settings
from .database import SessionLocal
from .models import AnalysisJob
from .services.analysis_runner import run_analysis_job
from .services.job_store import update_job


def _set_job(job_id: str, **fields) -> None:
    with SessionLocal() as db:
        job = db.get(AnalysisJob, job_id)
        if job is None:
            return
        for key, value in fields.items():
            setattr(job, key, value)
        job.updated_at = datetime.now(timezone.utc)
        db.commit()


async def analyze_job(
    ctx,
    job_id: str,
    contract_id: int,
    user_id: int,
    playbook_id: int | None = None,
):
    _set_job(job_id, status="running", stage="segmenting", progress=12, error="")
    update_job(job_id, status="running", stage="segmenting", progress=12, message="开始审查")
    try:
        await asyncio.to_thread(
            run_analysis_job, contract_id, user_id, job_id, playbook_id
        )
        _set_job(
            job_id,
            status="completed",
            stage="completed",
            progress=100,
            message="审查完成",
        )
    except Exception as exc:  # noqa: BLE001
        _set_job(
            job_id,
            status="queued",
            stage="queued",
            progress=0,
            error=str(exc)[:4000],
            message="执行失败，等待 ARQ 重试",
        )
        raise


class WorkerSettings:
    functions = [analyze_job]
    redis_settings = RedisSettings.from_dsn(settings.redis_url)
    max_tries = 3
    job_timeout = 300
