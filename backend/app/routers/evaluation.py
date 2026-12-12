from fastapi import APIRouter, Depends

from ..auth import get_current_user
from ..models import User
from ..services.evaluation import evaluate_cases

router = APIRouter(prefix="/evaluation", tags=["evaluation"])


@router.get("")
def get_evaluation(_: User = Depends(get_current_user)) -> dict:
    """返回规则评估集的实时结果。

    当前为 22 条合成回归集；真实合同回标需要脱敏合同 + 律师标注后替换
    evaluation/gold.json，接口与看板无需改动。
    """
    return evaluate_cases()
