import json

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile

from ..auth import get_current_user
from ..models import User
from ..services.evaluation import (
    evaluate_cases,
    parse_label_payload,
    validate_label_cases,
    write_local_labels,
)

router = APIRouter(prefix="/evaluation", tags=["evaluation"])


@router.get("")
def get_evaluation(_: User = Depends(get_current_user)) -> dict:
    """返回规则评估集的实时结果。

    当前为 22 条合成回归集；真实合同回标需要脱敏合同 + 律师标注后替换
    evaluation/gold.json，接口与看板无需改动。
    """
    return evaluate_cases()


@router.post("/import")
async def import_labels(
    file: UploadFile = File(...),
    _: User = Depends(get_current_user),
) -> dict:
    content = await file.read()
    if len(content) > 2 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="标注文件不能超过 2MB")
    try:
        cases = parse_label_payload(content, file.filename or "labels.json")
    except (ValueError, json.JSONDecodeError) as exc:
        raise HTTPException(status_code=400, detail=f"标注文件格式错误：{exc}") from exc
    if not cases:
        raise HTTPException(status_code=400, detail="标注文件没有样本")
    validation = validate_label_cases(cases)
    if not validation["valid"]:
        raise HTTPException(
            status_code=400,
            detail="；".join(validation["errors"][:5]),
        )
    write_local_labels(cases)
    return evaluate_cases()


@router.delete("/local")
def clear_local_labels(_: User = Depends(get_current_user)) -> dict:
    from pathlib import Path

    path = Path(__file__).resolve().parent.parent.parent / "evaluation" / "gold.local.json"
    if path.exists():
        path.unlink()
    return evaluate_cases()
