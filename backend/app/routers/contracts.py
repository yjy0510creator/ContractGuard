import asyncio
import json
import time
from datetime import datetime, timezone
from pathlib import Path

from fastapi import (
    APIRouter,
    BackgroundTasks,
    Depends,
    File,
    Form,
    HTTPException,
    Query,
    Request,
    UploadFile,
)
from fastapi.responses import PlainTextResponse, Response, StreamingResponse
from sqlalchemy import delete, or_, select
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..config import settings
from ..database import SessionLocal, get_db
from ..models import ChatMessage, Clause, ClauseVector, Contract, Finding, Playbook, User
from ..schemas import (
    ChatMessageOut,
    ChatRequest,
    ChatResponse,
    ClauseOut,
    ContractDetail,
    ContractListItem,
    FindingOut,
    FindingStatusUpdate,
    ReportOut,
)
from ..services.analyzer import analyze_contract, build_report_markdown
from ..services.cache import cache
from ..services.diff import align_clauses
from ..services.job_store import create_job, get_job, update_job
from ..services.llm import get_llm
from ..services.parser import ParseError, parse_document
from ..services.security import rate_limit
from ..services.segmenter import guess_contract_type, split_clauses
from ..services.storage import save_upload
from ..services.vector_store import search_similar

router = APIRouter(prefix="/contracts", tags=["contracts"])


def _owned(db: Session, contract_id: int, user: User) -> Contract:
    contract = db.get(Contract, contract_id)
    if contract is None or contract.user_id != user.id:
        raise HTTPException(status_code=404, detail="合同不存在或无权访问")
    return contract


def _to_item(contract: Contract) -> ContractListItem:
    findings = contract.findings
    return ContractListItem(
        id=contract.id,
        title=contract.title,
        counterparty=contract.counterparty,
        contract_type=contract.contract_type,
        status=contract.status,
        risk_score=contract.risk_score,
        risk_level=contract.risk_level,
        summary=contract.summary,
        provider=contract.provider,
        model=contract.model,
        version_label=contract.version_label,
        source=contract.source,
        created_at=contract.created_at,
        analyzed_at=contract.analyzed_at,
        finding_count=len(findings),
        critical_count=sum(1 for item in findings if item.severity == "critical"),
    )


def _to_detail(contract: Contract) -> ContractDetail:
    base = _to_item(contract).model_dump()
    return ContractDetail(
        **base,
        file_name=contract.file_name,
        raw_text=contract.raw_text,
        overall_advice=contract.overall_advice,
        analysis_ms=contract.analysis_ms,
        meta=contract.meta or {},
        clauses=[ClauseOut.model_validate(item) for item in contract.clauses],
        findings=[FindingOut.model_validate(item) for item in contract.findings],
        runs=[item for item in contract.runs][:10],
    )


@router.get("", response_model=list[ContractListItem])
def list_contracts(
    q: str = Query(default="", max_length=100),
    status: str = Query(default=""),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[ContractListItem]:
    stmt = select(Contract).where(Contract.user_id == current_user.id)
    if q:
        like = f"%{q}%"
        stmt = stmt.where(
            or_(Contract.title.ilike(like), Contract.counterparty.ilike(like))
        )
    if status:
        stmt = stmt.where(Contract.status == status)
    stmt = stmt.order_by(Contract.created_at.desc())
    return [_to_item(item) for item in db.scalars(stmt).all()]


@router.get("/samples")
def sample_contracts(
    db: Session = Depends(get_db), current_user: User = Depends(get_current_user)
) -> list[dict]:
    stmt = (
        select(Contract)
        .where(Contract.user_id == current_user.id, Contract.source == "sample")
        .order_by(Contract.created_at.desc())
    )
    items = []
    seen = set()
    for contract in db.scalars(stmt).all():
        key = (contract.meta or {}).get("sample_key")
        if key in seen:
            continue
        seen.add(key)
        items.append(
            {
                "key": key,
                "contract_id": contract.id,
                "title": contract.title,
                "counterparty": contract.counterparty,
                "type": contract.contract_type,
                "risk_score": contract.risk_score,
                "risk_level": contract.risk_level,
            }
        )
    return items


def _resolve_playbook(
    db: Session, user_id: int, playbook_id: int | None
) -> Playbook | None:
    if playbook_id:
        playbook = db.get(Playbook, playbook_id)
        if playbook is not None and playbook.user_id == user_id:
            return playbook
    return db.scalar(
        select(Playbook).where(
            Playbook.user_id == user_id, Playbook.is_default.is_(True)
        )
    )


async def _prepare_upload(
    file: UploadFile,
    title: str,
    counterparty: str,
    contract_type: str,
    user: User,
    db: Session,
    status: str = "analyzing",
) -> Contract:
    content = await file.read()
    if len(content) > settings.max_upload_mb * 1024 * 1024:
        raise HTTPException(
            status_code=400, detail=f"文件不能超过 {settings.max_upload_mb}MB"
        )
    try:
        parsed = parse_document(file.filename or "contract.txt", content)
    except ParseError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    saved = save_upload(user.id, file.filename or "contract.txt", content)
    segment = split_clauses(parsed.text)
    resolved_title = title.strip() or segment.title or (file.filename or "未命名合同").rsplit(".", 1)[0]
    resolved_type = contract_type.strip() or guess_contract_type(resolved_title, parsed.text)

    contract = Contract(
        user_id=user.id,
        title=resolved_title[:240],
        counterparty=counterparty.strip(),
        contract_type=resolved_type,
        file_name=file.filename or Path(saved).name,
        file_path=str(saved),
        raw_text=parsed.text,
        status=status,
        source="upload",
        meta={
            "pages": parsed.page_count,
            "kind": parsed.kind,
            "original_size": len(content),
        },
    )
    db.add(contract)
    db.commit()
    db.refresh(contract)
    return contract


def _run_analysis_job(
    contract_id: int, user_id: int, job_id: str, playbook_id: int | None = None
) -> None:
    update_job(
        job_id,
        status="running",
        stage="segmenting",
        progress=12,
        message="开始审查",
    )
    try:
        with SessionLocal() as db:
            contract = db.get(Contract, contract_id)
            if contract is None:
                update_job(job_id, status="failed", error="合同不存在", progress=100)
                return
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


@router.post("", response_model=ContractDetail, status_code=201)
async def create_contract(
    request: Request,
    file: UploadFile = File(...),
    title: str = Form(default=""),
    counterparty: str = Form(default=""),
    contract_type: str = Form(default=""),
    playbook_id: int | None = Form(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ContractDetail:
    rate_limit(
        request,
        "upload",
        settings.upload_rate_limit,
        60,
        identity=str(current_user.id),
    )
    contract = await _prepare_upload(
        file, title, counterparty, contract_type, current_user, db
    )
    playbook = _resolve_playbook(db, current_user.id, playbook_id)

    try:
        analyze_contract(db, contract, playbook)
    except Exception as exc:  # noqa: BLE001
        contract.status = "failed"
        contract.summary = f"分析失败：{exc}"
        db.commit()
        raise HTTPException(status_code=500, detail="合同分析失败，请稍后重试") from exc
    cache.delete(f"dashboard:{current_user.id}")
    db.refresh(contract)
    return _to_detail(contract)


@router.post("/async", status_code=202)
async def create_contract_async(
    request: Request,
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    title: str = Form(default=""),
    counterparty: str = Form(default=""),
    contract_type: str = Form(default=""),
    playbook_id: int | None = Form(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    rate_limit(
        request,
        "upload",
        settings.upload_rate_limit,
        60,
        identity=str(current_user.id),
    )
    contract = await _prepare_upload(
        file, title, counterparty, contract_type, current_user, db, status="queued"
    )
    job_id = create_job(contract.id, current_user.id)
    background_tasks.add_task(
        _run_analysis_job, contract.id, current_user.id, job_id, playbook_id
    )
    cache.delete(f"dashboard:{current_user.id}")
    return {
        "contract_id": contract.id,
        "job_id": job_id,
        "status": "queued",
    }


@router.get("/{contract_id}/job/{job_id}")
def analysis_job(
    contract_id: int,
    job_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    _owned(db, contract_id, current_user)
    state = get_job(job_id)
    if state is None or state.get("contract_id") != contract_id:
        raise HTTPException(status_code=404, detail="审查任务不存在或已过期")
    if state.get("user_id") != current_user.id:
        raise HTTPException(status_code=404, detail="审查任务不存在或已过期")
    return state


@router.get("/{contract_id}/events")
async def analysis_events(
    contract_id: int,
    job_id: str = Query(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _owned(db, contract_id, current_user)
    initial = get_job(job_id)
    if initial is None or initial.get("contract_id") != contract_id:
        raise HTTPException(status_code=404, detail="审查任务不存在或已过期")
    if initial.get("user_id") != current_user.id:
        raise HTTPException(status_code=404, detail="审查任务不存在或已过期")

    async def stream():
        last: dict | None = None
        while True:
            state = get_job(job_id)
            if state is None:
                yield 'data: {"status":"failed","error":"任务已过期"}\n\n'
                break
            if state != last:
                yield f"data: {json.dumps(state, ensure_ascii=False)}\n\n"
                last = state
            if state.get("status") in {"completed", "failed"}:
                break
            await asyncio.sleep(0.45)

    return StreamingResponse(
        stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.get("/{contract_id}/similar")
def similar_clauses(
    contract_id: int,
    clause_id: int = Query(...),
    limit: int = Query(default=5, ge=1, le=10),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[dict]:
    contract = _owned(db, contract_id, current_user)
    clause = db.get(Clause, clause_id)
    if clause is None or clause.contract_id != contract.id:
        raise HTTPException(status_code=404, detail="条款不存在")
    return search_similar(
        db,
        user_id=current_user.id,
        query=clause.raw,
        exclude_contract_id=contract.id,
        limit=limit,
    )


@router.delete("/{contract_id}", status_code=204)
def delete_contract(
    contract_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    contract = _owned(db, contract_id, current_user)
    # 解除子版本引用，删除向量与本地原文件，再删除主记录。
    for child in db.scalars(select(Contract).where(Contract.parent_id == contract.id)).all():
        child.parent_id = None
    db.execute(delete(ClauseVector).where(ClauseVector.contract_id == contract.id))
    file_path = Path(contract.file_path or "")
    if contract.file_path and not contract.file_path.startswith("obs://"):
        try:
            if file_path.is_file():
                file_path.unlink()
        except OSError:
            pass
    db.delete(contract)
    db.commit()
    cache.delete(f"dashboard:{current_user.id}")
    return Response(status_code=204)


@router.get("/{contract_id}", response_model=ContractDetail)
def get_contract(
    contract_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ContractDetail:
    return _to_detail(_owned(db, contract_id, current_user))


@router.post("/{contract_id}/analyze", response_model=ContractDetail)
def reanalyze(
    contract_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ContractDetail:
    contract = _owned(db, contract_id, current_user)
    playbook = db.scalar(
        select(Playbook).where(
            Playbook.user_id == current_user.id, Playbook.is_default.is_(True)
        )
    )
    analyze_contract(db, contract, playbook)
    cache.delete(f"dashboard:{current_user.id}")
    db.refresh(contract)
    return _to_detail(contract)


@router.get("/{contract_id}/report", response_model=ReportOut)
def get_report(
    contract_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ReportOut:
    contract = _owned(db, contract_id, current_user)
    return ReportOut(
        contract=_to_detail(contract),
        generated_at=datetime.now(timezone.utc),
        markdown=build_report_markdown(contract),
    )


@router.get("/{contract_id}/report.md", response_class=PlainTextResponse)
def download_report(
    contract_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> PlainTextResponse:
    contract = _owned(db, contract_id, current_user)
    markdown = build_report_markdown(contract)
    filename = f"contractguard-report-{contract.id}.md"
    return PlainTextResponse(
        markdown,
        media_type="text/markdown; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/{contract_id}/messages", response_model=list[ChatMessageOut])
def get_messages(
    contract_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[ChatMessageOut]:
    contract = _owned(db, contract_id, current_user)
    return [ChatMessageOut.model_validate(item) for item in contract.messages[-30:]]


@router.post("/{contract_id}/chat", response_model=ChatResponse)
def chat(
    contract_id: int,
    payload: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ChatResponse:
    contract = _owned(db, contract_id, current_user)
    # Redis 限流：同一用户每分钟最多 30 次问答；未配置 Redis 时使用进程内计数。
    rate_key = f"chat-rate:{current_user.id}:{int(time.time() // 60)}"
    if cache.incr(rate_key, ttl=65) > 30:
        raise HTTPException(status_code=429, detail="问答请求过于频繁，请稍后再试")
    user_message = ChatMessage(
        contract_id=contract.id,
        user_id=current_user.id,
        role="user",
        content=payload.question,
        citations=[],
    )
    db.add(user_message)
    db.flush()

    answer, citations = get_llm().chat(
        contract, contract.clauses, contract.findings, payload.question
    )
    assistant = ChatMessage(
        contract_id=contract.id,
        user_id=current_user.id,
        role="assistant",
        content=answer,
        citations=citations,
    )
    db.add(assistant)
    db.commit()
    db.refresh(assistant)
    db.refresh(user_message)
    return ChatResponse(
        answer=answer,
        citations=citations,
        messages=[
            ChatMessageOut.model_validate(user_message),
            ChatMessageOut.model_validate(assistant),
        ],
    )


@router.patch("/findings/{finding_id}", response_model=FindingOut)
def update_finding(
    finding_id: int,
    payload: FindingStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> FindingOut:
    finding = db.get(Finding, finding_id)
    if finding is None:
        raise HTTPException(status_code=404, detail="风险项不存在")
    contract = db.get(Contract, finding.contract_id)
    if contract is None or contract.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="风险项不存在")
    finding.status = payload.status
    db.commit()
    db.refresh(finding)
    return FindingOut.model_validate(finding)


@router.get("/{contract_id}/compare/{baseline_id}")
def compare_versions(
    contract_id: int,
    baseline_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    current = _owned(db, contract_id, current_user)
    baseline = _owned(db, baseline_id, current_user)

    def map_findings(contract: Contract) -> dict[str, Finding]:
        return {finding.rule_id: finding for finding in contract.findings}

    current_map = map_findings(current)
    baseline_map = map_findings(baseline)
    resolved_ids = set(baseline_map) - set(current_map)
    introduced_ids = set(current_map) - set(baseline_map)
    remaining_ids = set(current_map) & set(baseline_map)

    def brief(finding: Finding) -> dict:
        return {
            "rule_id": finding.rule_id,
            "title": finding.title,
            "severity": finding.severity,
            "category": finding.category,
        }

    return {
        "current": {
            "id": current.id,
            "title": current.title,
            "version": current.version_label,
            "risk_score": current.risk_score,
            "risk_level": current.risk_level,
            "finding_count": len(current.findings),
        },
        "baseline": {
            "id": baseline.id,
            "title": baseline.title,
            "version": baseline.version_label,
            "risk_score": baseline.risk_score,
            "risk_level": baseline.risk_level,
            "finding_count": len(baseline.findings),
        },
        "score_delta": current.risk_score - baseline.risk_score,
        "resolved": [brief(baseline_map[key]) for key in sorted(resolved_ids)],
        "introduced": [brief(current_map[key]) for key in sorted(introduced_ids)],
        "remaining": [brief(current_map[key]) for key in sorted(remaining_ids)],
        "clause_changes": align_clauses(baseline.clauses, current.clauses),
    }
