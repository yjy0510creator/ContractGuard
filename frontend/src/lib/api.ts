import type {
  ChatMessage,
  CompareResult,
  ContractDetail,
  ContractListItem,
  DashboardSummary,
  Finding,
  EvaluationReport,
  Playbook,
  PlaybookConfig,
  Rule,
  SimilarClause,
  User,
} from "./types";

const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? "/api";
const TOKEN_KEY = "contractguard_token";
const USER_KEY = "contractguard_user";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getCachedUser(): User | null {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

function persistSession(token: string, user: User) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (response.status === 401) {
    clearSession();
    throw new ApiError("登录状态已失效，请刷新页面", 401);
  }
  if (!response.ok) {
    let detail = `请求失败（${response.status}）`;
    try {
      const body = await response.json();
      if (typeof body.detail === "string") detail = body.detail;
      else if (Array.isArray(body.detail)) detail = body.detail[0]?.msg ?? detail;
    } catch {
      // keep fallback message
    }
    throw new ApiError(detail, response.status);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export async function login(email: string, password: string): Promise<User> {
  const result = await request<{ access_token: string; user: User }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  persistSession(result.access_token, result.user);
  return result.user;
}

export async function ensureDemoSession(): Promise<User> {
  const token = getToken();
  if (token) {
    try {
      const user = await request<User>("/auth/me");
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      return user;
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) throw error;
    }
  }
  return login("demo@contractguard.cn", "Demo@2026");
}

export interface AnalysisEvent {
  status: string;
  stage: string;
  progress: number;
  message: string;
  error?: string;
  risk_score?: number;
  finding_count?: number;
}

export async function streamContractEvents(
  contractId: number,
  jobId: string,
  onEvent: (event: AnalysisEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  const token = getToken();
  const response = await fetch(
    `${API_BASE}/contracts/${contractId}/events?job_id=${encodeURIComponent(jobId)}`,
    {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      signal,
    },
  );
  if (!response.ok || !response.body) {
    throw new ApiError("无法建立审查进度连接", response.status);
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const blocks = buffer.split("\n\n");
    buffer = blocks.pop() ?? "";
    for (const block of blocks) {
      const dataLine = block
        .split("\n")
        .find((line) => line.startsWith("data:"));
      if (!dataLine) continue;
      try {
        onEvent(JSON.parse(dataLine.slice(5).trim()) as AnalysisEvent);
      } catch {
        // 忽略单条损坏事件，等待下一条
      }
    }
  }
}

export const api = {
  me: () => request<User>("/auth/me"),
  dashboard: () => request<DashboardSummary>("/dashboard/summary"),
  contracts: (params?: { q?: string; status?: string }) => {
    const search = new URLSearchParams();
    if (params?.q) search.set("q", params.q);
    if (params?.status) search.set("status", params.status);
    const suffix = search.toString() ? `?${search.toString()}` : "";
    return request<ContractListItem[]>(`/contracts${suffix}`);
  },
  contract: (id: number) => request<ContractDetail>(`/contracts/${id}`),
  similarClauses: (contractId: number, clauseId: number, limit = 5) =>
    request<SimilarClause[]>(
      `/contracts/${contractId}/similar?clause_id=${clauseId}&limit=${limit}`,
    ),
  evaluation: () => request<EvaluationReport>("/evaluation"),
  importEvaluation: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<EvaluationReport>("/evaluation/import", {
      method: "POST",
      body: form,
    });
  },
  clearEvaluation: () =>
    request<EvaluationReport>("/evaluation/local", { method: "DELETE" }),
  precedents: (q = "", riskLevel = "", limit = 12) => {
    const params = new URLSearchParams({ limit: String(limit) });
    if (q) params.set("q", q);
    if (riskLevel) params.set("risk_level", riskLevel);
    return request<{
      query: string;
      items: SimilarClause[];
      stats: { clauses: number; contracts: number; high_risk_clauses: number };
    }>(`/precedents?${params.toString()}`);
  },
  samples: () =>
    request<
      {
        key: string;
        contract_id: number;
        title: string;
        counterparty: string;
        type: string;
        risk_score: number;
        risk_level: string;
      }[]
    >("/contracts/samples"),
  createContract: (form: FormData) =>
    request<ContractDetail>("/contracts", { method: "POST", body: form }),
  createContractAsync: (form: FormData) =>
    request<{ contract_id: number; job_id: string; status: string }>("/contracts/async", {
      method: "POST",
      body: form,
    }),
  analysisJob: (contractId: number, jobId: string) =>
    request<{
      status: string;
      stage: string;
      progress: number;
      message: string;
      error?: string;
      risk_score?: number;
      finding_count?: number;
    }>(`/contracts/${contractId}/job/${jobId}`),
  reanalyze: (id: number) =>
    request<ContractDetail>(`/contracts/${id}/analyze`, { method: "POST" }),
  report: (id: number) =>
    request<{ contract: ContractDetail; generated_at: string; markdown: string }>(
      `/contracts/${id}/report`,
    ),
  messages: (id: number) => request<ChatMessage[]>(`/contracts/${id}/messages`),
  chat: (id: number, question: string) =>
    request<{ answer: string; citations: unknown[]; messages: ChatMessage[] }>(
      `/contracts/${id}/chat`,
      { method: "POST", body: JSON.stringify({ question }) },
    ),
  updateFinding: (id: number, status: string) =>
    request<Finding>(`/contracts/findings/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  compare: (currentId: number, baselineId: number) =>
    request<CompareResult>(`/contracts/${currentId}/compare/${baselineId}`),
  rules: (language = "zh") => request<Rule[]>(`/rules?language=${language}`),
  playbook: () => request<Playbook>("/playbook"),
  updatePlaybook: (payload: {
    name?: string;
    risk_appetite?: PlaybookConfig["risk_appetite"];
    config?: PlaybookConfig;
  }) =>
    request<Playbook>("/playbook", { method: "PUT", body: JSON.stringify(payload) }),
};
