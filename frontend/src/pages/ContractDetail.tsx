import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import clsx from "clsx";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Copy,
  Download,
  FileText,
  GitCompareArrows,
  Loader2,
  MessageSquareText,
  RefreshCw,
  Scale,
  Send,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { api, ApiError } from "../lib/api";
import type {
  ChatMessage,
  Clause,
  CompareResult,
  ContractDetail,
  ContractListItem,
  Finding,
  Severity,
} from "../lib/types";
import { RiskBadge, SeverityBadge, StatusBadge } from "../components/Badges";
import { RiskGauge } from "../components/RiskGauge";
import { RichText } from "../components/RichText";
import {
  clauseLabel,
  clauseRef,
  formatDuration,
  relativeTime,
  severityLabels,
  severityScore,
} from "../lib/format";

type Tab = "risks" | "document" | "negotiation" | "chat" | "compare";

const tabs: { key: Tab; label: string; icon: typeof ShieldAlert }[] = [
  { key: "risks", label: "风险清单", icon: ShieldAlert },
  { key: "document", label: "原文对照", icon: FileText },
  { key: "negotiation", label: "谈判建议", icon: MessageSquareText },
  { key: "chat", label: "合同问答", icon: MessageSquareText },
  { key: "compare", label: "版本对比", icon: GitCompareArrows },
];

function providerLabel(provider: string): string {
  if (provider.startsWith("maas")) return "华为云 MaaS";
  return "规则引擎 + Mock";
}

export function ContractDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const contractId = Number(id);
  const [contract, setContract] = useState<ContractDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("risks");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [severityFilter, setSeverityFilter] = useState<Severity | "all">("all");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [sending, setSending] = useState(false);
  const [compare, setCompare] = useState<CompareResult | null>(null);
  const [compareLoading, setCompareLoading] = useState(false);
  const [baselineId, setBaselineId] = useState<number | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const load = () => {
    setLoading(true);
    setError("");
    Promise.all([api.contract(contractId), api.messages(contractId).catch(() => [])])
      .then(([detail, history]) => {
        setContract(detail);
        setMessages(history);
        const sorted = [...detail.findings].sort(
          (a, b) =>
            severityScore[b.severity] - severityScore[a.severity] ||
            b.confidence - a.confidence,
        );
        setSelectedId(sorted[0]?.id ?? null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "合同加载失败"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!Number.isFinite(contractId)) {
      setError("合同编号不正确");
      setLoading(false);
      return;
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contractId]);

  const sortedFindings = useMemo(() => {
    if (!contract) return [];
    return [...contract.findings].sort(
      (a, b) =>
        severityScore[b.severity] - severityScore[a.severity] ||
        b.confidence - a.confidence,
    );
  }, [contract]);

  const filteredFindings = useMemo(
    () =>
      severityFilter === "all"
        ? sortedFindings
        : sortedFindings.filter((finding) => finding.severity === severityFilter),
    [sortedFindings, severityFilter],
  );

  const selected = useMemo(
    () => sortedFindings.find((finding) => finding.id === selectedId) ?? sortedFindings[0],
    [sortedFindings, selectedId],
  );

  const selectedClause = useMemo(
    () => contract?.clauses.find((clause) => clause.id === selected?.clause_id),
    [contract, selected],
  );

  const clauseOf = (finding: Finding): Clause | undefined =>
    contract?.clauses.find((clause) => clause.id === finding.clause_id);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2200);
  };

  const copy = async (text: string, label = "已复制") => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(label);
    } catch {
      showToast("复制失败，请手动选择文本");
    }
  };

  const reanalyze = async () => {
    setBusy(true);
    try {
      const next = await api.reanalyze(contractId);
      setContract(next);
      const sorted = [...next.findings].sort(
        (a, b) => severityScore[b.severity] - severityScore[a.severity],
      );
      setSelectedId(sorted[0]?.id ?? null);
      showToast("已按当前审查策略重新分析");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "重新分析失败");
    } finally {
      setBusy(false);
    }
  };

  const updateFinding = async (finding: Finding, status: string) => {
    try {
      const updated = await api.updateFinding(finding.id, status);
      setContract((current) =>
        current
          ? {
              ...current,
              findings: current.findings.map((item) =>
                item.id === updated.id ? updated : item,
              ),
            }
          : current,
      );
      showToast(status === "resolved" ? "已标记为解决" : "已忽略该项");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "操作失败");
    }
  };

  const sendQuestion = async (text?: string) => {
    const content = (text ?? question).trim();
    if (!content || sending) return;
    setQuestion("");
    setSending(true);
    const optimistic: ChatMessage = {
      id: Date.now(),
      role: "user",
      content,
      citations: [],
      created_at: new Date().toISOString(),
    };
    setMessages((current) => [...current, optimistic]);
    try {
      const result = await api.chat(contractId, content);
      setMessages((current) => [...current, ...result.messages.filter((m) => m.role === "assistant")]);
    } catch (err) {
      setMessages((current) => [
        ...current,
        {
          id: Date.now() + 1,
          role: "assistant",
          content:
            err instanceof ApiError ? err.message : "问答服务暂时不可用，请稍后重试。",
          citations: [],
          created_at: new Date().toISOString(),
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const loadCompare = async (baseline: number) => {
    setCompareLoading(true);
    setBaselineId(baseline);
    try {
      setCompare(await api.compare(contractId, baseline));
    } catch (err) {
      showToast(err instanceof Error ? err.message : "版本对比失败");
    } finally {
      setCompareLoading(false);
    }
  };

  useEffect(() => {
    if (tab !== "compare" || compare || compareLoading) return;
    api
      .contracts()
      .then((items: ContractListItem[]) => {
        const current = items.find((item) => item.id === contractId);
        const candidates = items.filter((item) => item.id !== contractId);
        const sameParty = candidates.filter(
          (item) => current && item.counterparty === current.counterparty,
        );
        const pool = sameParty.length > 0 ? sameParty : candidates;
        const preferred =
          pool.find((item) => !item.title.includes("修订")) ?? pool[0] ?? null;
        if (preferred) void loadCompare(preferred.id);
      })
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, contractId, compare, compareLoading]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-40 animate-pulse rounded bg-ink/[0.06]" />
        <div className="h-48 animate-pulse rounded-2xl bg-ink/[0.05]" />
        <div className="h-80 animate-pulse rounded-2xl bg-ink/[0.05]" />
      </div>
    );
  }

  if (error || !contract) {
    return (
      <div className="card flex flex-col items-center justify-center px-6 py-24 text-center">
        <ShieldAlert size={26} className="text-rust" />
        <h2 className="mt-4 font-display text-xl font-semibold">合同加载失败</h2>
        <p className="mt-2 text-[12px] text-slate">{error}</p>
        <button onClick={() => navigate("/app/contracts")} className="btn-primary mt-5">
          返回合同列表
        </button>
      </div>
    );
  }

  const critical = contract.findings.filter((item) => item.severity === "critical").length;
  const high = contract.findings.filter((item) => item.severity === "high").length;
  const openCount = contract.findings.filter((item) => item.status === "open").length;
  const tabsWithCount: { key: Tab; label: string; icon: typeof ShieldAlert; count?: number }[] =
    tabs.map((item) => ({
      ...item,
      count:
        item.key === "risks"
          ? contract.findings.length
          : item.key === "negotiation"
            ? critical + high
            : undefined,
    }));

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
        <div className="min-w-0">
          <button
            onClick={() => navigate("/app/contracts")}
            className="inline-flex items-center gap-1.5 text-[11px] text-slate transition hover:text-ink"
          >
            <ArrowLeft size={13} />
            返回合同列表
          </button>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <h1 className="font-display text-[24px] font-semibold tracking-tight sm:text-[28px]">
              {contract.title}
            </h1>
            <span className="rounded-full border border-ink/10 px-2 py-0.5 text-[10px] text-slate">
              {contract.version_label}
            </span>
            <StatusBadge status={contract.status} />
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate">
            <span>相对方：{contract.counterparty || "未填写"}</span>
            <span>{contract.contract_type}</span>
            <span>{contract.clauses.length} 条 / {String(contract.meta?.chars ?? "—")} 字</span>
            <span>审查于 {relativeTime(contract.analyzed_at)}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button onClick={reanalyze} disabled={busy} className="btn-ghost">
            {busy ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
            重新审查
          </button>
          <Link to={`/app/contracts/${contract.id}/report`} className="btn-ghost">
            <Download size={14} />
            导出报告
          </Link>
          <button onClick={() => setTab("compare")} className="btn-primary">
            <GitCompareArrows size={14} />
            版本对比
          </button>
        </div>
      </div>

      <div className="card relative overflow-hidden p-5 sm:p-6">
        <div className="pointer-events-none absolute inset-y-0 right-0 w-1/3 bg-gradient-to-l from-gold/[0.07] to-transparent" />
        <div className="relative grid gap-5 lg:grid-cols-[auto_1fr_auto] lg:items-center">
          <div className="flex justify-center lg:justify-start">
            <RiskGauge score={contract.risk_score} level={contract.risk_level} size={148} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <RiskBadge level={contract.risk_level} />
              <span className="text-[10px] text-slate">
                {contract.findings.length} 项风险 · {critical} 项极高 · {high} 项高 · {openCount} 项待处理
              </span>
            </div>
            <p className="mt-3 max-w-3xl text-[12.5px] leading-6 text-ink/75">
              {contract.summary}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {[
                ["审查引擎", providerLabel(contract.provider)],
                ["模型", contract.model],
                ["耗时", formatDuration(contract.analysis_ms)],
                ["评分口径", "越低风险越高"],
              ].map(([label, value]) => (
                <span
                  key={label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-white/60 px-2.5 py-1 text-[10px]"
                >
                  <span className="text-slate">{label}</span>
                  <span className="font-medium text-ink/80">{value}</span>
                </span>
              ))}
            </div>
          </div>
          <div className="hidden max-w-[250px] rounded-xl border border-gold/20 bg-gold/[0.05] p-3.5 lg:block">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold text-[#8A6A2F]">
              <Sparkles size={11} />
              审查结论
            </div>
            <p className="mt-1.5 line-clamp-4 text-[10.5px] leading-5 text-ink/65">
              {contract.overall_advice}
            </p>
            <button
              onClick={() => setTab("negotiation")}
              className="mt-2 inline-flex items-center gap-1 text-[10px] font-medium text-[#8A6A2F] hover:underline"
            >
              查看谈判清单
              <ArrowRight size={10} />
            </button>
          </div>
        </div>
      </div>

      <div className="flex gap-1 overflow-x-auto rounded-xl border border-ink/[0.08] bg-white/50 p-1">
        {tabsWithCount.map((item) => (
          <button
            key={item.key}
            onClick={() => setTab(item.key)}
            className={clsx(
              "flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-[11.5px] font-medium transition sm:px-4",
              tab === item.key
                ? "bg-ink text-paper shadow-sm"
                : "text-slate hover:bg-ink/[0.04] hover:text-ink",
            )}
          >
            <item.icon size={14} />
            {item.label}
            {item.count !== undefined && (
              <span
                className={clsx(
                  "rounded-full px-1.5 py-0.5 text-[9px] tabular-nums",
                  tab === item.key ? "bg-paper/15 text-paper/80" : "bg-ink/[0.06] text-slate",
                )}
              >
                {item.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {tab === "risks" && (
        <div className="grid gap-5 xl:grid-cols-[0.92fr_1.08fr]">
          <div className="card flex flex-col overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/[0.07] px-4 py-3">
              <div className="flex items-center gap-1 rounded-lg bg-ink/[0.035] p-1">
                {(["all", "critical", "high", "medium", "low"] as const).map((key) => (
                  <button
                    key={key}
                    onClick={() => setSeverityFilter(key)}
                    className={clsx(
                      "rounded-md px-2 py-1 text-[10px] font-medium transition",
                      severityFilter === key
                        ? "bg-white text-ink shadow-sm"
                        : "text-slate hover:text-ink",
                    )}
                  >
                    {key === "all" ? "全部" : severityLabels[key]}
                    <span className="ml-1 text-[8px] text-slate/60">
                      {key === "all"
                        ? contract.findings.length
                        : contract.findings.filter((item) => item.severity === key).length}
                    </span>
                  </button>
                ))}
              </div>
              <span className="text-[10px] text-slate">按严重度排序</span>
            </div>

            <div className="max-h-[680px] flex-1 space-y-2 overflow-y-auto p-3">
              {filteredFindings.map((finding, index) => {
                const clause = clauseOf(finding);
                const active = selected?.id === finding.id;
                return (
                  <button
                    key={finding.id}
                    onClick={() => setSelectedId(finding.id)}
                    className={clsx(
                      "group w-full rounded-xl border p-3.5 text-left transition",
                      active
                        ? "border-gold/60 bg-gold/[0.06] shadow-sm"
                        : "border-ink/[0.07] bg-white/45 hover:border-ink/20 hover:bg-white/80",
                    )}
                  >
                    <div className="flex items-start gap-2">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-ink/[0.05] text-[9px] font-semibold text-slate">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <SeverityBadge severity={finding.severity} />
                          <span className="rounded bg-ink/[0.04] px-1.5 py-0.5 text-[9px] text-slate">
                            {finding.category}
                          </span>
                          {finding.status !== "open" && (
                            <span className="rounded bg-moss/10 px-1.5 py-0.5 text-[9px] text-moss">
                              {finding.status === "resolved" ? "已解决" : "已忽略"}
                            </span>
                          )}
                        </div>
                        <div className="mt-1.5 text-[12px] font-medium leading-5">
                          {finding.title}
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-[10px] text-slate">
                          <span>{clause ? clauseRef(clause) : "全文"}</span>
                          <span className="h-2.5 w-px bg-ink/10" />
                          <span>置信度 {Math.round(finding.confidence * 100)}%</span>
                        </div>
                      </div>
                      <ChevronRight
                        size={14}
                        className={clsx(
                          "mt-1 shrink-0 transition",
                          active ? "text-[#8A6A2F]" : "text-ink/15 group-hover:text-ink/40",
                        )}
                      />
                    </div>
                  </button>
                );
              })}
              {filteredFindings.length === 0 && (
                <div className="px-4 py-10 text-center text-[11px] text-slate">
                  当前筛选下没有风险项。
                </div>
              )}
            </div>
          </div>

          {selected && (
            <div className="card overflow-hidden">
              <div className="border-b border-ink/[0.07] px-5 py-4 sm:px-6">
                <div className="flex flex-wrap items-center gap-2">
                  <SeverityBadge severity={selected.severity} />
                  <span className="rounded-full bg-ink/[0.05] px-2 py-0.5 text-[9px] text-slate">
                    {selected.rule_id}
                  </span>
                  <span className="text-[10px] text-slate">{selected.category}</span>
                  <span className="ml-auto text-[10px] text-slate">
                    置信度 {Math.round(selected.confidence * 100)}%
                  </span>
                </div>
                <h2 className="mt-2 font-display text-[19px] font-semibold leading-7">
                  {selected.title}
                </h2>
                <div className="mt-1 text-[10.5px] text-slate">
                  {selectedClause ? clauseLabel(selectedClause) : "适用于合同全文"}
                </div>
              </div>

              <div className="max-h-[600px] space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
                <section>
                  <div className="eyebrow">风险说明</div>
                  <p className="mt-2 text-[12.5px] leading-6 text-ink/75">{selected.description}</p>
                </section>

                <section>
                  <div className="flex items-center justify-between">
                    <div className="eyebrow">原文依据</div>
                    {selectedClause && (
                      <button
                        onClick={() => setTab("document")}
                        className="inline-flex items-center gap-1 text-[10px] text-slate hover:text-ink"
                      >
                        定位原文
                        <ChevronRight size={10} />
                      </button>
                    )}
                  </div>
                  <blockquote className="mt-2 rounded-xl border-l-2 border-gold/60 bg-gold/[0.06] px-3.5 py-3 text-[12px] leading-6 text-ink/70">
                    “{selected.evidence}”
                  </blockquote>
                </section>

                <section className="rounded-xl border border-moss/20 bg-moss/[0.045] p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-moss">
                      <Scale size={12} />
                      建议修订
                    </div>
                    <button
                      onClick={() => copy(selected.suggestion, "修订建议已复制")}
                      className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[9.5px] text-moss transition hover:bg-moss/10"
                    >
                      <Copy size={10} />
                      复制
                    </button>
                  </div>
                  <p className="mt-2 text-[12px] leading-6 text-ink/75">{selected.suggestion}</p>
                </section>

                <div className="grid gap-3 sm:grid-cols-2">
                  <section className="rounded-xl border border-ink/[0.08] bg-white/50 p-4">
                    <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#8A6A2F]">
                      <MessageSquareText size={12} />
                      谈判话术
                    </div>
                    <p className="mt-2 text-[11.5px] leading-6 text-ink/70">
                      {selected.negotiation}
                    </p>
                  </section>
                  <section className="rounded-xl border border-rust/15 bg-rust/[0.035] p-4">
                    <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-rust">
                      <ShieldAlert size={12} />
                      让步底线
                    </div>
                    <p className="mt-2 text-[11.5px] leading-6 text-ink/70">
                      {selected.fallback}
                    </p>
                  </section>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink/[0.07] pt-4">
                  <div className="text-[10px] text-slate">
                    法律参考：{selected.legal_basis || "—"} · 来源：{providerLabel(selected.source)}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => updateFinding(selected, "ignored")}
                      className="rounded-full border border-ink/10 px-3 py-1.5 text-[10px] text-slate transition hover:border-ink/25 hover:text-ink"
                    >
                      忽略
                    </button>
                    <button
                      onClick={() => updateFinding(selected, "resolved")}
                      className="inline-flex items-center gap-1 rounded-full bg-moss px-3 py-1.5 text-[10px] font-medium text-white transition hover:bg-[#276b4f]"
                    >
                      <Check size={11} />
                      标记已解决
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "document" && (
        <div className="grid gap-5 lg:grid-cols-[240px_1fr]">
          <div className="card h-fit p-3 lg:sticky lg:top-24">
            <div className="px-2 pb-2 text-[10px] font-semibold uppercase tracking-wider text-slate">
              条款目录
            </div>
            <div className="max-h-[560px] space-y-1 overflow-y-auto">
              {contract.clauses.map((clause) => (
                <button
                  key={clause.id}
                  onClick={() => {
                    const first = sortedFindings.find((item) => item.clause_id === clause.id);
                    if (first) {
                      setSelectedId(first.id);
                      setTab("risks");
                    }
                    document
                      .getElementById(`clause-${clause.id}`)
                      ?.scrollIntoView({ behavior: "smooth", block: "center" });
                  }}
                  className={clsx(
                    "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[10.5px] transition hover:bg-ink/[0.04]",
                    clause.risk_count > 0 ? "text-ink/80" : "text-slate",
                  )}
                >
                  <span className="w-5 shrink-0 text-[9px] text-slate/60">
                    {clause.index > 0 ? clause.index : "首"}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{clause.heading}</span>
                  {clause.risk_count > 0 && (
                    <span
                      className={clsx(
                        "h-1.5 w-1.5 shrink-0 rounded-full",
                        clause.risk_level === "critical"
                          ? "bg-rust"
                          : clause.risk_level === "high"
                            ? "bg-amber"
                            : clause.risk_level === "medium"
                              ? "bg-gold"
                              : "bg-moss",
                      )}
                    />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-ink/[0.07] px-5 py-3">
              <div className="text-[11px] text-slate">
                原文共 {contract.clauses.length} 条 · 高风险条款已用左侧色条标记
              </div>
              <div className="flex items-center gap-3 text-[9px] text-slate">
                {(["critical", "high", "medium"] as const).map((severity) => (
                  <span key={severity} className="inline-flex items-center gap-1">
                    <span
                      className={clsx(
                        "h-1.5 w-1.5 rounded-full",
                        severity === "critical"
                          ? "bg-rust"
                          : severity === "high"
                            ? "bg-amber"
                            : "bg-gold",
                      )}
                    />
                    {severityLabels[severity]}
                  </span>
                ))}
              </div>
            </div>
            <div className="max-h-[720px] overflow-y-auto px-5 py-4 sm:px-7">
              {contract.clauses.map((clause) => {
                const findings = sortedFindings.filter((item) => item.clause_id === clause.id);
                return (
                  <div
                    key={clause.id}
                    id={`clause-${clause.id}`}
                    className={clsx(
                      "group relative border-b border-ink/[0.05] py-4 pl-3 last:border-0",
                      clause.risk_count > 0 &&
                        "border-l-2 border-l-gold/60 bg-gradient-to-r from-gold/[0.035] to-transparent",
                      clause.risk_level === "critical" && "!border-l-rust/70",
                      clause.risk_level === "high" && "!border-l-amber/70",
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-[12px] font-semibold text-ink/85">{clause.heading}</h3>
                      {findings.length > 0 && (
                        <button
                          onClick={() => {
                            setSelectedId(findings[0].id);
                            setTab("risks");
                          }}
                          className="shrink-0 rounded-full border border-gold/30 bg-gold/[0.08] px-2 py-0.5 text-[9px] text-[#8A6A2F] opacity-0 transition group-hover:opacity-100"
                        >
                          {findings.length} 项风险 · 查看
                        </button>
                      )}
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-[11.5px] leading-7 text-ink/65">
                      {clause.text}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {tab === "negotiation" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/25 bg-gold/[0.06] px-4 py-3">
            <div>
              <div className="text-[12px] font-semibold text-[#8A6A2F]">谈判作战卡</div>
              <div className="mt-0.5 text-[10.5px] text-slate">
                按优先级排序，可直接复制到邮件或会议纪要。
              </div>
            </div>
            <button
              onClick={() =>
                copy(
                  sortedFindings
                    .filter((item) => ["critical", "high"].includes(item.severity))
                    .map(
                      (item, index) =>
                        `${index + 1}. ${item.title}\n修订：${item.suggestion}\n话术：${item.negotiation}\n底线：${item.fallback}`,
                    )
                    .join("\n\n"),
                  "谈判要点已复制",
                )
              }
              className="btn-ghost !bg-white/60"
            >
              <Copy size={13} />
              复制全部要点
            </button>
          </div>

          {sortedFindings
            .filter((item) => ["critical", "high"].includes(item.severity))
            .map((finding, index) => {
              const clause = clauseOf(finding);
              return (
                <div key={finding.id} className="card overflow-hidden">
                  <div className="flex items-center gap-3 border-b border-ink/[0.07] px-5 py-3">
                    <span className="font-display text-[18px] font-semibold text-ink/20">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <SeverityBadge severity={finding.severity} />
                    <span className="text-[12.5px] font-semibold">{finding.title}</span>
                    <span className="ml-auto text-[10px] text-slate">
                      {clause ? clauseRef(clause) : "全文"}
                    </span>
                  </div>
                  <div className="grid gap-4 px-5 py-4 lg:grid-cols-3">
                    <div>
                      <div className="text-[9.5px] font-semibold uppercase tracking-wider text-slate">
                        建议修订
                      </div>
                      <p className="mt-1.5 text-[11px] leading-6 text-ink/70">{finding.suggestion}</p>
                    </div>
                    <div>
                      <div className="text-[9.5px] font-semibold uppercase tracking-wider text-slate">
                        谈判话术
                      </div>
                      <p className="mt-1.5 text-[11px] leading-6 text-ink/70">{finding.negotiation}</p>
                    </div>
                    <div>
                      <div className="text-[9.5px] font-semibold uppercase tracking-wider text-rust/80">
                        让步底线
                      </div>
                      <p className="mt-1.5 text-[11px] leading-6 text-ink/70">{finding.fallback}</p>
                    </div>
                  </div>
                </div>
              );
            })}
        </div>
      )}

      {tab === "chat" && (
        <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
          <div id="chat-panel" className="card flex min-h-[560px] flex-col overflow-hidden">
            <div className="flex items-center gap-2 border-b border-ink/[0.07] px-5 py-3">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-ink">
                <Sparkles size={13} className="text-gold" />
              </div>
              <div>
                <div className="text-[11.5px] font-semibold">合同问答</div>
                <div className="text-[9.5px] text-slate">只基于本合同原文回答，并给出来源条款</div>
              </div>
              <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-moss/10 px-2 py-0.5 text-[9px] text-moss">
                <span className="h-1.5 w-1.5 rounded-full bg-moss" />
                在线
              </span>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
              {messages.length === 0 && (
                <div className="rounded-xl border border-gold/20 bg-gold/[0.05] p-4">
                  <div className="text-[11px] font-medium text-[#8A6A2F]">你好，我是契约盾助手。</div>
                  <p className="mt-1.5 text-[11px] leading-6 text-ink/65">
                    我已经读完《{contract.title}》，共 {contract.clauses.length} 条，
                    识别 {contract.findings.length} 项风险。你可以直接问我：
                  </p>
                </div>
              )}

              {messages.map((message) => (
                <div
                  key={message.id}
                  className={clsx(
                    "flex gap-2.5",
                    message.role === "user" ? "flex-row-reverse" : "",
                  )}
                >
                  <div
                    className={clsx(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold",
                      message.role === "user"
                        ? "bg-ink text-paper"
                        : "bg-gold/20 text-[#8A6A2F]",
                    )}
                  >
                    {message.role === "user" ? "你" : <Sparkles size={12} />}
                  </div>
                  <div
                    className={clsx(
                      "max-w-[85%] rounded-2xl px-4 py-3",
                      message.role === "user"
                        ? "bg-ink text-paper"
                        : "border border-ink/[0.08] bg-white/70",
                    )}
                  >
                    {message.role === "user" ? (
                      <p className="text-[12px] leading-6">{message.content}</p>
                    ) : (
                      <RichText content={message.content} className="text-[11.5px]" />
                    )}
                    {message.citations?.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5 border-t border-ink/[0.06] pt-2">
                        {message.citations.slice(0, 4).map((citation, index) => (
                          <button
                            key={`${message.id}-${index}`}
                            onClick={() => {
                              const clause = contract.clauses.find(
                                (item) => item.id === citation.clause_id,
                              );
                              if (clause) {
                                const finding = sortedFindings.find(
                                  (item) => item.clause_id === clause.id,
                                );
                                if (finding) {
                                  setSelectedId(finding.id);
                                  setTab("risks");
                                }
                              }
                            }}
                            className="rounded-full border border-gold/30 bg-gold/[0.07] px-2 py-0.5 text-[9px] text-[#8A6A2F] transition hover:bg-gold/15"
                          >
                            {citation.clause_index > 0
                              ? `第${citation.clause_index}条`
                              : "合同首部"}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {sending && (
                <div className="flex gap-2.5">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gold/20">
                    <Sparkles size={12} className="text-[#8A6A2F]" />
                  </div>
                  <div className="flex items-center gap-1 rounded-2xl border border-ink/[0.08] bg-white/70 px-4 py-3">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gold [animation-delay:-0.2s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gold [animation-delay:-0.1s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gold" />
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <div className="border-t border-ink/[0.07] p-3">
              <div className="flex items-end gap-2 rounded-xl border border-ink/10 bg-white/60 p-2 focus-within:border-gold">
                <textarea
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      void sendQuestion();
                    }
                  }}
                  rows={2}
                  placeholder="问点什么，例如：如果对方坚持无限责任，我的底线是什么？"
                  className="max-h-28 min-h-[44px] flex-1 resize-none bg-transparent px-2 py-1.5 text-[11.5px] leading-5 outline-none placeholder:text-slate/60"
                />
                <button
                  onClick={() => void sendQuestion()}
                  disabled={!question.trim() || sending}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink text-paper transition hover:bg-ink-soft disabled:opacity-40"
                >
                  <Send size={13} />
                </button>
              </div>
              <div className="mt-1.5 px-2 text-[9px] text-slate">
                回答仅基于合同文本，不构成正式法律意见。
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="card p-4">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate">
                试试这样问
              </div>
              <div className="mt-3 space-y-2">
                {[
                  "这份合同最大的风险是什么？",
                  "付款条件合理吗？",
                  "知识产权归谁？",
                  "如果对方坚持无限责任，我的底线是什么？",
                  "合同里有哪些对乙方不利的条款？",
                ].map((item) => (
                  <button
                    key={item}
                    onClick={() => void sendQuestion(item)}
                    className="w-full rounded-lg border border-ink/[0.08] bg-white/50 px-3 py-2 text-left text-[10.5px] leading-5 text-ink/70 transition hover:border-gold/40 hover:bg-gold/[0.05]"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-ink/[0.08] bg-ink/[0.025] p-4">
              <div className="text-[10px] font-semibold text-slate">引用规则</div>
              <p className="mt-1.5 text-[10px] leading-5 text-slate/80">
                每个回答都会标注原文条款；点击条款编号可跳转到风险详情。
              </p>
            </div>
          </div>
        </div>
      )}

      {tab === "compare" && (
        <div className="space-y-4">
          <div className="card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-semibold">版本对比</h2>
                <p className="mt-1 text-[11px] text-slate">
                  对比同一相对方的两个版本，确认风险是否真正被修订。
                </p>
              </div>
              {compare && (
                <div className="flex items-center gap-2 text-[10px] text-slate">
                  <span>基线：{compare.baseline.version}</span>
                  <span className="rounded-full bg-moss/10 px-2 py-0.5 font-medium text-moss">
                    评分 {compare.score_delta >= 0 ? "+" : ""}
                    {compare.score_delta}
                  </span>
                </div>
              )}
            </div>

            {compareLoading && (
              <div className="flex items-center justify-center py-16 text-[11px] text-slate">
                <Loader2 size={16} className="mr-2 animate-spin" />
                正在对比两个版本…
              </div>
            )}

            {!compareLoading && !compare && (
              <div className="py-14 text-center text-[11px] text-slate">
                暂无可对比的历史版本。上传一份修订版后即可自动对比。
              </div>
            )}

            {compare && (
              <>
                <div className="mt-5 grid gap-3 md:grid-cols-[1fr_auto_1fr] md:items-center">
                  <div className="rounded-xl border border-ink/[0.08] bg-white/50 p-4">
                    <div className="text-[9.5px] uppercase tracking-wider text-slate">当前版本</div>
                    <div className="mt-1 truncate text-[12px] font-semibold">{compare.current.version}</div>
                    <div className="mt-2 flex items-center gap-2">
                      <span className="font-display text-[26px] font-semibold">
                        {compare.current.risk_score}
                      </span>
                      <RiskBadge level={compare.current.risk_level} />
                    </div>
                    <div className="mt-1 text-[10px] text-slate">
                      {compare.current.finding_count} 项风险
                    </div>
                  </div>
                  <div className="flex flex-col items-center justify-center px-3">
                    <div className="text-[9px] text-slate">评分变化</div>
                    <div
                      className={clsx(
                        "font-display text-[22px] font-semibold",
                        compare.score_delta >= 0 ? "text-moss" : "text-rust",
                      )}
                    >
                      {compare.score_delta >= 0 ? "+" : ""}
                      {compare.score_delta}
                    </div>
                    <ArrowRight size={15} className="mt-1 text-slate/40" />
                  </div>
                  <div className="rounded-xl border border-ink/[0.08] bg-white/50 p-4">
                    <div className="text-[9.5px] uppercase tracking-wider text-slate">基线版本</div>
                    <div className="mt-1 truncate text-[12px] font-semibold">{compare.baseline.version}</div>
                    <div className="mt-2 flex items-center gap-2">
                      <span className="font-display text-[26px] font-semibold">
                        {compare.baseline.risk_score}
                      </span>
                      <RiskBadge level={compare.baseline.risk_level} />
                    </div>
                    <div className="mt-1 text-[10px] text-slate">
                      {compare.baseline.finding_count} 项风险
                    </div>
                  </div>
                </div>

                <div className="mt-5 grid gap-4 md:grid-cols-3">
                  {[
                    {
                      title: "已解决",
                      items: compare.resolved,
                      tone: "text-moss",
                      dot: "bg-moss",
                      bg: "bg-moss/[0.04] border-moss/15",
                    },
                    {
                      title: "仍存在",
                      items: compare.remaining,
                      tone: "text-amber",
                      dot: "bg-amber",
                      bg: "bg-amber/[0.04] border-amber/15",
                    },
                    {
                      title: "新引入",
                      items: compare.introduced,
                      tone: "text-rust",
                      dot: "bg-rust",
                      bg: "bg-rust/[0.035] border-rust/15",
                    },
                  ].map((group) => (
                    <div key={group.title} className={clsx("rounded-xl border p-4", group.bg)}>
                      <div className={clsx("text-[10px] font-semibold", group.tone)}>
                        {group.title} · {group.items.length}
                      </div>
                      <div className="mt-2 space-y-1.5">
                        {group.items.length === 0 && (
                          <div className="text-[10px] text-slate/70">无</div>
                        )}
                        {group.items.map((item) => (
                          <div
                            key={item.rule_id}
                            className="flex items-start gap-1.5 text-[10.5px] leading-5 text-ink/70"
                          >
                            <span className={clsx("mt-2 h-1 w-1 shrink-0 rounded-full", group.dot)} />
                            {item.title}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-[70] -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-[11px] font-medium text-paper shadow-lift">
          {toast}
        </div>
      )}
    </div>
  );
}
