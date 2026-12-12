from collections import Counter
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..database import get_db
from ..models import Contract, User
from ..schemas import DashboardSummary
from ..services.cache import cache
from .contracts import _to_item

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/summary", response_model=DashboardSummary)
def summary(
    db: Session = Depends(get_db), current_user: User = Depends(get_current_user)
) -> DashboardSummary:
    cache_key = f"dashboard:{current_user.id}"
    cached = cache.get_json(cache_key)
    if cached is not None:
        return DashboardSummary.model_validate(cached)

    contracts = list(
        db.scalars(
            select(Contract)
            .where(Contract.user_id == current_user.id)
            .order_by(Contract.created_at.desc())
        ).all()
    )
    completed = [item for item in contracts if item.status == "completed"]
    findings = [finding for contract in completed for finding in contract.findings]

    risk_distribution = Counter(contract.risk_level for contract in completed)
    category_counter = Counter(finding.category for finding in findings)
    critical_by_category = Counter(
        finding.category for finding in findings if finding.severity == "critical"
    )
    category_distribution = [
        {
            "name": name,
            "count": count,
            "critical": critical_by_category.get(name, 0),
        }
        for name, count in category_counter.most_common(8)
    ]

    today = datetime.now(timezone.utc).date()
    trend = []
    for offset in range(6, -1, -1):
        day = today - timedelta(days=offset)
        day_contracts = [
            item
            for item in completed
            if item.created_at and item.created_at.date() == day
        ]
        trend.append(
            {
                "date": day.strftime("%m/%d"),
                "count": len(day_contracts),
                "avg_score": round(
                    sum(item.risk_score for item in day_contracts) / len(day_contracts), 1
                )
                if day_contracts
                else None,
            }
        )

    avg_score = (
        round(sum(item.risk_score for item in completed) / len(completed), 1)
        if completed
        else 0.0
    )
    avg_seconds = (
        round(sum(item.analysis_ms for item in completed) / len(completed) / 1000, 1)
        if completed
        else 0.0
    )
    recent = [_to_item(item) for item in contracts[:5]]

    summary_data = DashboardSummary(
        total_contracts=len(contracts),
        completed_contracts=len(completed),
        avg_risk_score=avg_score,
        high_risk_count=sum(
            1 for item in completed if item.risk_level in {"high", "critical"}
        ),
        total_findings=len(findings),
        critical_findings=sum(1 for item in findings if item.severity == "critical"),
        avg_analysis_seconds=avg_seconds,
        estimated_hours_saved=round(len(completed) * 2.5, 1),
        risk_distribution={
            "low": risk_distribution.get("low", 0),
            "medium": risk_distribution.get("medium", 0),
            "high": risk_distribution.get("high", 0),
            "critical": risk_distribution.get("critical", 0),
        },
        category_distribution=category_distribution,
        trend=trend,
        recent_contracts=recent,
    )
    cache.set_json(cache_key, summary_data.model_dump(mode="json"), ttl=30)
    return summary_data
