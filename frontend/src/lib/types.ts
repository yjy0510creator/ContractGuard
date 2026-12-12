export type Severity = "critical" | "high" | "medium" | "low";
export type RiskLevel = "critical" | "high" | "medium" | "low";

export interface User {
  id: number;
  email: string;
  name: string;
  company: string;
  role: string;
}

export interface Clause {
  id: number;
  index: number;
  heading: string;
  text: string;
  risk_level: string;
  risk_count: number;
}

export interface Finding {
  id: number;
  clause_id: number | null;
  rule_id: string;
  title: string;
  category: string;
  severity: Severity;
  description: string;
  evidence: string;
  suggestion: string;
  negotiation: string;
  fallback: string;
  legal_basis: string;
  confidence: number;
  grounding_score: number;
  source: string;
  status: string;
}

export interface AnalysisRun {
  id: number;
  status: string;
  provider: string;
  model: string;
  latency_ms: number;
  input_chars: number;
  findings_count: number;
  created_at: string;
}

export interface ContractListItem {
  id: number;
  title: string;
  counterparty: string;
  contract_type: string;
  status: string;
  risk_score: number;
  risk_level: RiskLevel;
  summary: string;
  provider: string;
  model: string;
  version_label: string;
  source: string;
  created_at: string;
  analyzed_at: string | null;
  finding_count: number;
  critical_count: number;
}

export interface ContractDetail extends ContractListItem {
  file_name: string;
  raw_text: string;
  overall_advice: string;
  analysis_ms: number;
  meta: Record<string, unknown>;
  clauses: Clause[];
  findings: Finding[];
  runs: AnalysisRun[];
}

export interface ChatMessage {
  id: number;
  role: "user" | "assistant";
  content: string;
  citations: Citation[];
  created_at: string;
}

export interface Citation {
  clause_id: number;
  clause_index: number;
  heading: string;
  quote: string;
  relevance?: number;
  verified?: boolean;
  grounding_score?: number;
}

export interface DashboardSummary {
  total_contracts: number;
  completed_contracts: number;
  avg_risk_score: number;
  high_risk_count: number;
  total_findings: number;
  critical_findings: number;
  avg_analysis_seconds: number;
  estimated_hours_saved: number;
  risk_distribution: Record<RiskLevel, number>;
  category_distribution: { name: string; count: number; critical: number }[];
  trend: { date: string; count: number; avg_score: number | null }[];
  recent_contracts: ContractListItem[];
}

export interface Rule {
  id: string;
  title: string;
  category: string;
  severity: Severity;
  description: string;
  suggestion: string;
  negotiation: string;
  fallback: string;
  legal_basis: string;
  tags: string[];
  contract_types: string[];
}

export interface PlaybookConfig {
  risk_appetite: "conservative" | "balanced" | "aggressive";
  liability_cap_multiple: number;
  max_payment_days: number;
  require_mutual_termination: boolean;
  require_ip_ownership: boolean;
  preferred_jurisdiction: string;
  blocked_clauses: string[];
  contract_type_thresholds?: Record<string, { max_payment_days?: number; liability_cap_multiple?: number }>;
  custom_rules: { name: string; description: string; pattern?: string; severity: Severity }[];
}

export interface Playbook {
  id: number;
  name: string;
  risk_appetite: "conservative" | "balanced" | "aggressive";
  config: PlaybookConfig;
  is_default: boolean;
  updated_at: string;
}

export interface EvaluationCase {
  id: string;
  text: string;
  expected: string[];
  predicted: string[];
  ok: boolean;
  failure_type?: "none" | "false_negative" | "false_positive" | "mixed";
  missing?: string[];
  extra?: string[];
}

export interface EvaluationReport {
  generated_at: string;
  dataset: string;
  cases: number;
  positive_cases: number;
  negative_cases: number;
  rules_evaluated: number;
  tp: number;
  fp: number;
  fn: number;
  precision: number;
  recall: number;
  f1: number;
  grounding_coverage: number;
  confidence_intervals: {
    precision: [number, number];
    recall: [number, number];
    f1: [number, number];
  };
  failure_attribution: {
    false_negative: number;
    false_positive: number;
    mixed: number;
  };
  dataset_validation: {
    valid: boolean;
    errors: string[];
    warnings: string[];
  };
  per_rule: Record<string, { title: string; tp: number; fp: number; fn: number }>;
  details: EvaluationCase[];
}

export interface SimilarClause {
  clause_id: number;
  contract_id: number;
  contract_title: string;
  clause_index: number;
  heading: string;
  text: string;
  risk_score: number;
  risk_level: RiskLevel;
  similarity: number;
}

export interface CompareResult {
  current: {
    id: number;
    title: string;
    version: string;
    risk_score: number;
    risk_level: RiskLevel;
    finding_count: number;
  };
  baseline: {
    id: number;
    title: string;
    version: string;
    risk_score: number;
    risk_level: RiskLevel;
    finding_count: number;
  };
  score_delta: number;
  resolved: { rule_id: string; title: string; severity: Severity; category: string }[];
  introduced: { rule_id: string; title: string; severity: Severity; category: string }[];
  remaining: { rule_id: string; title: string; severity: Severity; category: string }[];
  clause_changes?: {
    added: { after_index: number; after_heading: string; after: string }[];
    removed: { before_index: number; before_heading: string; before: string }[];
    modified: {
      before_index: number;
      after_index: number;
      before_heading: string;
      after_heading: string;
      similarity: number;
      before: string;
      after: string;
    }[];
    summary: { added: number; removed: number; modified: number; unchanged: number };
  };
}
