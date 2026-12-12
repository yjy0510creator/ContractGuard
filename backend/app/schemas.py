from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class UserOut(ORMModel):
    id: int
    email: str
    name: str
    company: str
    role: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=4, max_length=128)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class ClauseOut(ORMModel):
    id: int
    index: int
    heading: str
    text: str
    risk_level: str
    risk_count: int


class FindingOut(ORMModel):
    id: int
    clause_id: int | None
    rule_id: str
    title: str
    category: str
    severity: str
    description: str
    evidence: str
    suggestion: str
    negotiation: str
    fallback: str
    legal_basis: str
    confidence: float
    grounding_score: float = 0.0
    source: str
    status: str


class AnalysisRunOut(ORMModel):
    id: int
    status: str
    provider: str
    model: str
    latency_ms: int
    input_chars: int
    findings_count: int
    created_at: datetime


class ContractListItem(ORMModel):
    id: int
    title: str
    counterparty: str
    contract_type: str
    status: str
    risk_score: int
    risk_level: str
    summary: str
    provider: str
    model: str
    version_label: str
    source: str
    created_at: datetime
    analyzed_at: datetime | None
    finding_count: int = 0
    critical_count: int = 0


class ContractDetail(ContractListItem):
    file_name: str
    raw_text: str
    overall_advice: str
    analysis_ms: int
    meta: dict[str, Any]
    clauses: list[ClauseOut]
    findings: list[FindingOut]
    runs: list[AnalysisRunOut]


class ChatMessageOut(ORMModel):
    id: int
    role: str
    content: str
    citations: list[dict[str, Any]]
    created_at: datetime


class ChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=1000)


class ChatResponse(BaseModel):
    answer: str
    citations: list[dict[str, Any]] = []
    messages: list[ChatMessageOut] = []


class FindingStatusUpdate(BaseModel):
    status: str = Field(pattern="^(open|accepted|ignored|resolved)$")


class RuleOut(BaseModel):
    id: str
    title: str
    category: str
    severity: str
    description: str
    suggestion: str
    negotiation: str
    fallback: str
    legal_basis: str
    tags: list[str] = []
    contract_types: list[str] = ["*"]


class PlaybookConfig(BaseModel):
    risk_appetite: str = Field(default="balanced", pattern="^(conservative|balanced|aggressive)$")
    liability_cap_multiple: float = 1.0
    max_payment_days: int = 60
    require_mutual_termination: bool = True
    require_ip_ownership: bool = True
    preferred_jurisdiction: str = "乙方所在地"
    blocked_clauses: list[str] = []
    custom_rules: list[dict[str, Any]] = []


class PlaybookOut(ORMModel):
    id: int
    name: str
    risk_appetite: str
    config: dict[str, Any]
    is_default: bool
    updated_at: datetime


class PlaybookUpdate(BaseModel):
    name: str | None = None
    risk_appetite: str | None = Field(default=None, pattern="^(conservative|balanced|aggressive)$")
    config: PlaybookConfig | None = None


class DashboardSummary(BaseModel):
    total_contracts: int
    completed_contracts: int
    avg_risk_score: float
    high_risk_count: int
    total_findings: int
    critical_findings: int
    avg_analysis_seconds: float
    estimated_hours_saved: float
    risk_distribution: dict[str, int]
    category_distribution: list[dict[str, Any]]
    trend: list[dict[str, Any]]
    recent_contracts: list[ContractListItem]


class ReportOut(BaseModel):
    contract: ContractDetail
    generated_at: datetime
    markdown: str


class HealthOut(BaseModel):
    status: str
    version: str
    llm_provider: str
    database: str
    cache: str = "memory"
    demo_mode: bool
