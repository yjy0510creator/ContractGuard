from datetime import datetime, timedelta, timezone
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from .auth import hash_password
from .models import Contract, Playbook, User
from .services.analyzer import analyze_contract
from .services.llm import MockLLM

SAMPLE_DIR = Path(__file__).resolve().parent.parent / "data" / "samples"

SAMPLES = [
    {
        "key": "saas",
        "file": "01_saas_procurement.txt",
        "title": "恒泰商业集团 SaaS 服务采购合同",
        "counterparty": "恒泰商业集团有限公司",
        "type": "服务合同",
        "version": "V1（对方版本）",
        "days_ago": 1,
    },
    {
        "key": "dev",
        "file": "02_software_development.txt",
        "title": "云帆医疗智慧随访系统开发合同",
        "counterparty": "云帆医疗科技（上海）有限公司",
        "type": "开发合同",
        "version": "V1",
        "days_ago": 4,
    },
    {
        "key": "nda",
        "file": "03_nda.txt",
        "title": "前海智造双向保密协议",
        "counterparty": "前海智造科技有限公司",
        "type": "保密协议",
        "version": "V1",
        "days_ago": 9,
    },
    {
        "key": "nda_en",
        "file": "05_nda_en.txt",
        "title": "Mutual NDA (English)",
        "counterparty": "Acme Industrial Inc.",
        "type": "NDA",
        "version": "V1",
        "days_ago": 2,
    },
    {
        "key": "saas_r1",
        "file": "04_saas_revised.txt",
        "title": "恒泰商业集团 SaaS 服务采购合同（修订版）",
        "counterparty": "恒泰商业集团有限公司",
        "type": "服务合同",
        "version": "V2（我方修订）",
        "days_ago": 0,
        "parent_key": "saas",
    },
]


def seed_database(db: Session) -> bool:
    if db.scalar(select(User).limit(1)) is not None:
        return False

    user = User(
        email="demo@contractguard.cn",
        name="林知远",
        company="星澜智能科技（杭州）有限公司",
        role="法务负责人",
        password_hash=hash_password("Demo@2026"),
    )
    db.add(user)
    db.flush()

    playbook = Playbook(
        user_id=user.id,
        name="星澜智能 · 销售合同审查策略",
        risk_appetite="balanced",
        is_default=True,
        config={
            "risk_appetite": "balanced",
            "liability_cap_multiple": 1.0,
            "max_payment_days": 60,
            "contract_type_thresholds": {
                # 采购合同通常账期更长，单独放宽；其他类型仍用全局阈值。
                "采购合同": {"max_payment_days": 90}
            },
            "require_mutual_termination": True,
            "require_ip_ownership": True,
            "preferred_jurisdiction": "乙方所在地",
            "blocked_clauses": [],
            "custom_rules": [
                {
                    "name": "数据出境限制",
                    "description": "未经书面同意，不得将客户数据传输至境外",
                    "pattern": "境外|出境|跨境传输",
                    "severity": "high",
                }
            ],
        },
    )
    db.add(playbook)
    db.commit()

    created: dict[str, Contract] = {}
    mock = MockLLM()
    for item in SAMPLES:
        path = SAMPLE_DIR / item["file"]
        if not path.exists():
            continue
        text = path.read_text(encoding="utf-8")
        contract = Contract(
            user_id=user.id,
            title=item["title"],
            counterparty=item["counterparty"],
            contract_type=item["type"],
            file_name=item["file"],
            file_path=str(path),
            raw_text=text,
            status="analyzing",
            source="sample",
            version_label=item["version"],
            parent_id=created[item["parent_key"]].id if item.get("parent_key") else None,
            meta={"sample_key": item["key"]},
        )
        db.add(contract)
        db.flush()
        analyze_contract(db, contract, playbook, llm_override=mock)
        stamp = datetime.now(timezone.utc) - timedelta(days=item["days_ago"])
        contract.created_at = stamp
        contract.analyzed_at = stamp
        db.add(contract)
        db.commit()
        created[item["key"]] = contract

    return True
