import logging
import threading
from datetime import datetime, timedelta, timezone

from sqlalchemy import select

from ..database import SessionLocal
from ..models import AnalysisJob
from .analysis_runner import run_analysis_job
from .job_store import create_job, update_job

logger = logging.getLogger("contractguard.jobs")


def _create_record(
    contract_id: int, user_id: int, playbook_id: int | None
) -> str:
    job_id = create_job(contract_id, user_id)
    with SessionLocal() as db:
        db.add(
            AnalysisJob(
                id=job_id,
                contract_id=contract_id,
                user_id=user_id,
                playbook_id=playbook_id,
                status="queued",
                stage="queued",
                progress=0,
                message="已进入审查队列",
            )
        )
        db.commit()
    return job_id


def enqueue(
    contract_id: int, user_id: int, playbook_id: int | None = None
) -> str:
    return _create_record(contract_id, user_id, playbook_id)


async def enqueue_arq(
    contract_id: int, user_id: int, playbook_id: int | None = None
) -> str:
    from arq import create_pool
    from arq.connections import RedisSettings

    from ..config import settings

    job_id = _create_record(contract_id, user_id, playbook_id)
    pool = await create_pool(RedisSettings.from_dsn(settings.redis_url))
    await pool.enqueue_job(
        "analyze_job",
        job_id,
        contract_id,
        user_id,
        playbook_id,
        _job_id=job_id,
    )
    await pool.aclose()
    return job_id


def _claim_next() -> AnalysisJob | None:
    with SessionLocal() as db:
        job = db.scalar(
            select(AnalysisJob)
            .where(
                AnalysisJob.status == "queued",
                AnalysisJob.next_run_at <= datetime.now(timezone.utc),
            )
            .order_by(AnalysisJob.created_at)
            .limit(1)
        )
        if job is None:
            return None
        job.status = "running"
        job.attempts += 1
        job.updated_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(job)
        # 脱离 session 后仍可读字段
        db.expunge(job)
        return job


def _finish(job_id: str, status: str, message: str, error: str = "") -> None:
    with SessionLocal() as db:
        job = db.get(AnalysisJob, job_id)
        if job is None:
            return
        job.status = status
        job.message = message
        job.error = error[:4000]
        job.updated_at = datetime.now(timezone.utc)
        db.commit()


def _retry_or_fail(job: AnalysisJob, error: str) -> None:
    with SessionLocal() as db:
        row = db.get(AnalysisJob, job.id)
        if row is None:
            return
        row.error = error[:4000]
        row.updated_at = datetime.now(timezone.utc)
        if row.attempts < row.max_attempts:
            row.status = "queued"
            row.stage = "queued"
            row.progress = 0
            row.message = f"第 {row.attempts} 次执行失败，等待重试"
            row.next_run_at = datetime.now(timezone.utc) + timedelta(
                seconds=min(60, 2**row.attempts)
            )
            db.commit()
            update_job(
                job.id,
                status="queued",
                stage="queued",
                progress=0,
                message=row.message,
                error=error,
            )
        else:
            row.status = "failed"
            row.stage = "failed"
            row.progress = 100
            row.message = "审查失败，已进入失败队列"
            db.commit()


def worker_loop(stop_event: threading.Event) -> None:
    # 单实例恢复：上次进程退出时处于 running 的任务重新入队。
    with SessionLocal() as db:
        for job in db.scalars(
            select(AnalysisJob).where(AnalysisJob.status == "running")
        ).all():
            job.status = "queued"
            job.stage = "queued"
            job.progress = 0
            job.message = "服务重启，任务重新入队"
        db.commit()

    while not stop_event.is_set():
        job = _claim_next()
        if job is None:
            stop_event.wait(0.8)
            continue
        try:
            run_analysis_job(
                job.contract_id, job.user_id, job.id, job.playbook_id
            )
            _finish(job.id, "completed", "审查完成")
        except Exception as exc:  # noqa: BLE001
            logger.exception("analysis job %s failed", job.id)
            _retry_or_fail(job, str(exc))


def start_worker() -> tuple[threading.Thread, threading.Event]:
    stop_event = threading.Event()
    thread = threading.Thread(
        target=worker_loop, args=(stop_event,), name="analysis-worker", daemon=True
    )
    thread.start()
    return thread, stop_event


def pending_counts() -> dict[str, int]:
    with SessionLocal() as db:
        rows = db.execute(
            select(AnalysisJob.status, AnalysisJob.id)
        ).all()
    counts: dict[str, int] = {}
    for status, _ in rows:
        counts[status] = counts.get(status, 0) + 1
    return counts
