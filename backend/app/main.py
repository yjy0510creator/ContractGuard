import logging
import time
import uuid
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, PlainTextResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import func, select, text

from . import __version__
from .config import settings
from .database import Base, SessionLocal, engine
from .models import ClauseVector, Contract
from .routers import auth, contracts, dashboard, evaluation, playbook, precedents, rules
from .schemas import HealthOut
from .seed import seed_database
from .services.cache import cache
from .services.job_queue import start_worker
from .services import metrics
from .services.security import check_runtime_security, security_headers
from .services.vector_store import index_contract

logger = logging.getLogger("contractguard")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")

FRONTEND_DIST = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"


@asynccontextmanager
async def lifespan(_: FastAPI):
    for warning in check_runtime_security():
        logger.warning("security: %s", warning)
    if engine.dialect.name == "postgresql":
        with engine.begin() as conn:
            conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seeded = seed_database(db)
        # 兼容升级：已有合同没有向量时自动补索引，失败不影响启动。
        if not seeded:
            for contract in db.scalars(
                select(Contract).where(Contract.status == "completed")
            ).all():
                count = db.scalar(
                    select(func.count())
                    .select_from(ClauseVector)
                    .where(ClauseVector.contract_id == contract.id)
                )
                if not count:
                    try:
                        index_contract(db, contract)
                    except Exception:  # noqa: BLE001
                        logger.exception("vector backfill failed for %s", contract.id)
    logger.info("ContractGuard started (seeded=%s, llm=%s)", seeded, settings.llm_provider)
    worker = None
    stop_event = None
    if settings.queue_backend.lower() != "arq":
        worker, stop_event = start_worker()
        logger.info("analysis worker started (thread=%s)", worker.name)
    else:
        logger.info("ARQ queue enabled; run `arq app.worker.WorkerSettings`")
    try:
        yield
    finally:
        if stop_event is not None and worker is not None:
            stop_event.set()
            worker.join(timeout=5)


app = FastAPI(
    title="契约盾 ContractGuard API",
    description="面向中小企业的 AI 合同风险管家 · 华为 ICT 大赛参赛作品",
    version=__version__,
    lifespan=lifespan,
)

@app.middleware("http")
async def observe_request(request, call_next):
    request_id = request.headers.get("x-request-id") or uuid.uuid4().hex[:16]
    started = time.perf_counter()
    try:
        response = await call_next(request)
    except Exception:
        metrics.record(request.method, request.url.path, 500, time.perf_counter() - started)
        raise
    elapsed = time.perf_counter() - started
    metrics.record(request.method, request.url.path, response.status_code, elapsed)
    response.headers["X-Request-ID"] = request_id
    logger.info(
        "request_id=%s method=%s path=%s status=%s ms=%.1f",
        request_id,
        request.method,
        request.url.path,
        response.status_code,
        elapsed * 1000,
    )
    return response


@app.middleware("http")
async def add_security_headers(request, call_next):
    response = await call_next(request)
    security_headers(response)
    if settings.app_env.lower() in {"prod", "production"}:
        response.headers.setdefault(
            "Strict-Transport-Security", "max-age=31536000; includeSubDomains"
        )
    return response


app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

api = settings.api_prefix
app.include_router(auth.router, prefix=api)
app.include_router(contracts.router, prefix=api)
app.include_router(dashboard.router, prefix=api)
app.include_router(rules.router, prefix=api)
app.include_router(playbook.router, prefix=api)
app.include_router(precedents.router, prefix=api)
app.include_router(evaluation.router, prefix=api)


@app.get(f"{api}/metrics", response_class=PlainTextResponse)
def prometheus_metrics() -> str:
    return metrics.render()


@app.get(f"{api}/health", response_model=HealthOut)
def health() -> HealthOut:
    return HealthOut(
        status="ok",
        version=__version__,
        llm_provider=settings.llm_provider,
        database=settings.database_url.split(":", 1)[0],
        cache=cache.backend,
        demo_mode=settings.demo_mode,
    )


if FRONTEND_DIST.exists():
    assets = FRONTEND_DIST / "assets"
    if assets.exists():
        app.mount("/assets", StaticFiles(directory=str(assets)), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def spa(full_path: str):
        if full_path.startswith("api"):
            raise HTTPException(status_code=404, detail="Not Found")
        candidate = FRONTEND_DIST / full_path
        if candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(FRONTEND_DIST / "index.html")


@app.get("/", include_in_schema=False)
def root() -> dict:
    return {
        "name": settings.app_name,
        "version": __version__,
        "docs": "/docs",
        "message": "前端尚未构建，请在 frontend 目录执行 npm run build。",
    }
