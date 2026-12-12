import type {
  ChatMessage,
  CompareResult,
  ContractDetail,
  ContractListItem,
  DashboardSummary,
  Finding,
  Playbook,
  PlaybookConfig,
  Rule,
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
  rules: () => request<Rule[]>("/rules"),
  playbook: () => request<Playbook>("/playbook"),
  updatePlaybook: (payload: {
    name?: string;
    risk_appetite?: PlaybookConfig["risk_appetite"];
    config?: PlaybookConfig;
  }) =>
    request<Playbook>("/playbook", { method: "PUT", body: JSON.stringify(payload) }),
};
