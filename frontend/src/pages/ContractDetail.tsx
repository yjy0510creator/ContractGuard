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
  Loader2,
  RefreshCw,
  Send,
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
  SimilarClause,
} from "../lib/types";
import { RichText } from "../components/RichText";
import {
  clauseLabel,
  clauseRef,
  formatDuration,
  relativeTime,
  severityScore,
} from "../lib/format";
import { useI18n } from "../lib/i18n";

type Tab = "risks" | "document" | "negotiation" | "chat" | "compare";

const tabs: { key: Tab; labelKey: string }[] = [
  { key: "risks", labelKey: "detail.tab.risks" },
  { key: "document", labelKey: "detail.tab.document" },
  { key: "negotiation", labelKey: "detail.tab.negotiation" },
  { key: "chat", labelKey: "detail.tab.chat" },
  { key: "compare", labelKey: "detail.tab.compare" },
];

const severityStyle: Record<Severity, string> = {
  critical: "border-seal text-seal",
  high: "border-amber text-amber",
  medium: "border-ochre text-ochre",
  low: "border-moss text-moss",
};

const severityBg: Record<Severity, string> = {
  critical: "bg-seal",
  high: "bg-amber",
  medium: "bg-ochre",
  low: "bg-moss",
};

function providerLabel(provider: string, t: (key: string) => string): string {
  if (provider.startsWith("maas")) return "Huawei Cloud MaaS";
  return t("provider.mock");
}

function Sev({ severity }: { severity: Severity }) {
  const { t } = useI18n();
  return (
    <span
      className={clsx(
        "inline-flex shrink-0 items-center border px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-wider",
        severityStyle[severity],
      )}
    >
      {t(`risk.${severity}`)}
    </span>
  );
}

function DocumentBody({
  contract,
  findings,
  onSelect,
}: {
  contract: ContractDetail;
  findings: Finding[];
  onSelect: (finding: Finding) => void;
}) {
  return (
    <div className="space-y-0">
      {contract.clauses.map((clause) => {
        const clauseFindings = findings.filter((item) => item.clause_id === clause.id);
        const top = clauseFindings[0];
        return (
          <div
            key={clause.id}
            id={`clause-${clause.id}`}
            className={clsx(
              "group relative grid grid-cols-[28px_1fr] gap-2 border-b border-line/60 py-4 last:border-0",
              clause.risk_count > 0 && "bg-seal/[0.018]",
            )}
          >
            <div className="pt-0.5 text-right font-mono text-[8.5px] text-slate/55">
              {clause.index > 0 ? String(clause.index).padStart(2, "0") : "序"}
            </div>
            <div
              className={clsx(
                "relative pl-3",
                clause.risk_count > 0 && "border-l",
                clause.risk_level === "critical"
                  ? "border-seal/60"
                  : clause.risk_level === "high"
                    ? "border-amber/55"
                    : clause.risk_level === "medium"
                      ? "border-ochre/45"
                      : clause.risk_count > 0
                        ? "border-moss/40"
                        : "border-transparent",
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-display text-[13px] font-semibold leading-6 text-ink/90">
                  {clause.heading}
                </h3>
                {clauseFindings.length > 0 && top && (
                  <button
                    onClick={() => onSelect(top)}
                    className="mt-0.5 inline-flex shrink-0 items-center gap-1 border border-line bg-paper-3 px-1.5 py-0.5 font-mono text-[7.5px] uppercase tracking-wider text-slate transition hover:border-ink/30 hover:text-ink"
                  >
                    批注 {clauseFindings.length}
                    <ChevronRight size={9} />
                  </button>
                )}
              </div>
              <p className="mt-2 whitespace-pre-wrap font-display text-[11.5px] leading-[2] text-ink/65">
                {clause.text}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ContractDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, lang } = useI18n();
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
  const [similar, setSimilar] = useState<SimilarClause[]>([]);
  const [similarLoading, setSimilarLoading] = useState(false);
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
      setMessages((current) => [
        ...current,
        ...result.messages.filter((message) => message.role === "assistant"),
      ]);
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

  useEffect(() => {
    if (!selected?.clause_id) {
      setSimilar([]);
      return;
    }
    let active = true;
    setSimilarLoading(true);
    api
      .similarClauses(contractId, selected.clause_id, 4)
      .then((items) => {
        if (active) setSimilar(items);
      })
      .catch(() => {
        if (active) setSimilar([]);
      })
      .finally(() => {
        if (active) setSimilarLoading(false);
      });
    return () => {
      active = false;
    };
  }, [contractId, selected?.clause_id]);

  const loadCompare = async (baseline: number) => {
    setCompareLoading(true);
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
        <div className="h-8 w-48 animate-pulse bg-ink/[0.06]" />
        <div className="h-28 animate-pulse border border-line bg-ink/[0.03]" />
        <div className="h-96 animate-pulse border border-line bg-ink/[0.03]" />
      </div>
    );
  }

  if (error || !contract) {
    return (
      <div className="border border-line bg-paper-3 px-6 py-24 text-center">
        <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-seal">
          Review unavailable
        </div>
        <h2 className="mt-3 font-display text-[22px] font-semibold">合同加载失败</h2>
        <p className="mt-2 text-[11.5px] text-slate">{error}</p>
        <button onClick={() => navigate("/app/contracts")} className="btn-primary mt-5">
          返回合同列表
        </button>
      </div>
    );
  }

  const critical = contract.findings.filter((item) => item.severity === "critical").length;
  const high = contract.findings.filter((item) => item.severity === "high").length;
  const openCount = contract.findings.filter((item) => item.status === "open").length;
  const riskText = {
    critical: "text-seal",
    high: "text-amber",
    medium: "text-ochre",
    low: "text-moss",
  }[contract.risk_level];
  const riskBorder = {
    critical: "border-seal",
    high: "border-amber",
    medium: "border-ochre",
    low: "border-moss",
  }[contract.risk_level];
  const riskBg = {
    critical: "bg-seal",
    high: "bg-amber",
    medium: "bg-ochre",
    low: "bg-moss",
  }[contract.risk_level];
  const playbookMeta = contract.meta?.playbook as
    | {
        risk_appetite?: string;
        max_payment_days?: number;
        liability_cap_multiple?: number;
        preferred_jurisdiction?: string;
      }
    | undefined;
  const playbookAdjustments = contract.meta?.playbook_adjustments as
    | { rule_id: string; action: string; reason: string }[]
    | undefined;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
        <div className="min-w-0">
          <Link
            to="/app/contracts"
            className="inline-flex items-center gap-1.5 font-mono text-[8.5px] uppercase tracking-wider text-slate transition hover:text-ink"
          >
            <ArrowLeft size={11} />
            Back to files
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2 font-mono text-[8px] uppercase tracking-wider text-slate">
            <span>CG-{String(contract.id).padStart(5, "0")}</span>
            <span className="h-2.5 w-px bg-line" />
            <span>{contract.version_label}</span>
            <span className="h-2.5 w-px bg-line" />
            <span className="inline-flex items-center gap-1.5">
              <span className={contract.status === "completed" ? "h-1.5 w-1.5 bg-moss" : "h-1.5 w-1.5 bg-amber"} />
              {contract.status === "completed" ? t("common.completed") : t("common.analyzing")}
            </span>
          </div>
          <h1 className="mt-1.5 font-display text-[26px] font-semibold leading-tight tracking-[-0.02em] sm:text-[32px]">
            {contract.title}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate">
            <span>
              {t("detail.counterparty")}: {contract.counterparty || t("common.noCounterparty")}
            </span>
            <span>{contract.contract_type}</span>
            {contract.meta?.language === "en" && (
              <span className="border border-ochre px-1 py-0.5 font-mono text-[7px] uppercase tracking-wider text-ochre">
                EN
              </span>
            )}
            <span>{contract.clauses.length} {t("detail.clauses")}</span>
            <span>
              {String(contract.meta?.chars ?? "—")}
              {contract.meta?.language === "en" ? " chars" : " 字"}
            </span>
            <span>{t("detail.reviewed")} {relativeTime(contract.analyzed_at)}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button onClick={reanalyze} disabled={busy} className="btn-ghost">
            {busy ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
            {t("detail.reanalyze")}
          </button>
          <Link to={`/app/contracts/${contract.id}/report`} className="btn-ghost">
            <Download size={13} />
            {t("detail.export")}
          </Link>
          <button onClick={() => setTab("compare")} className="btn-primary">
            {t("detail.compare")}
            <ArrowRight size={13} />
          </button>
        </div>
      </div>

      {/* Summary */}
      <section className="grid border-y border-line lg:grid-cols-[220px_1fr_240px]">
        <div className="border-b border-line py-5 pr-5 lg:border-b-0 lg:border-r">
          <div className="rule-label">Risk score</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className={clsx("font-display text-[48px] font-semibold leading-none tracking-[-0.04em]", riskText)}>
              {contract.risk_score}
            </span>
            <span className="font-mono text-[9px] text-slate">/ 100</span>
          </div>
          <div className={clsx("mt-2 inline-flex border px-2 py-0.5 font-mono text-[8px] uppercase tracking-wider", riskBorder, riskText)}>
            {contract.risk_level === "critical"
              ? lang === "en" ? "Critical risk" : "极高风险"
              : contract.risk_level === "high"
                ? lang === "en" ? "High risk" : "高风险"
                : contract.risk_level === "medium"
                  ? lang === "en" ? "Medium risk" : "中风险"
                  : lang === "en" ? "Low risk" : "低风险"}
          </div>
          <div className="mt-4 flex h-1 w-full bg-line">
            <div className={clsx("h-full", riskBg)} style={{ width: `${contract.risk_score}%` }} />
          </div>
        </div>

        <div className="border-b border-line py-5 lg:border-b-0 lg:border-r lg:px-6">
          <div className="rule-label">{t("detail.conclusion")}</div>
          <p className="mt-2 max-w-3xl font-display text-[12.5px] leading-6 text-ink/75">
            {contract.summary}
          </p>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 font-mono text-[8.5px] uppercase tracking-wider text-slate">
            <span>{contract.findings.length} findings</span>
            <span>{critical} critical</span>
            <span>{high} high</span>
            <span>{openCount} open</span>
          </div>
        </div>

        <div className="py-5 lg:pl-6">
          <div className="flex items-center justify-between">
            <div className="rule-label">Engine</div>
            <span className="font-mono text-[8px] text-slate">{formatDuration(contract.analysis_ms)}</span>
          </div>
          <div className="mt-2 text-[11px] font-medium">{providerLabel(contract.provider, t)}</div>
          <div className="mt-0.5 font-mono text-[8px] uppercase tracking-wider text-slate">
            {contract.model}
          </div>
          {playbookMeta && (
            <div className="mt-2 font-mono text-[7.5px] uppercase leading-4 tracking-wider text-slate">
              Playbook · {playbookMeta.risk_appetite ?? "balanced"} / ≤
              {playbookMeta.max_payment_days ?? 60}d /{" "}
              {(playbookMeta.liability_cap_multiple ?? 1).toFixed(1)}×
              {playbookAdjustments && playbookAdjustments.length > 0 && (
                <span className="ml-1 text-ochre">· {playbookAdjustments.length} adjust</span>
              )}
            </div>
          )}
          <button
            onClick={() => setTab("negotiation")}
            className="mt-3 inline-flex items-center gap-1 text-[10px] font-medium text-seal hover:underline"
          >
            {t("detail.viewNegotiation")}
            <ArrowRight size={10} />
          </button>
        </div>
      </section>

      {/* Tabs */}
      <div className="flex gap-6 overflow-x-auto border-b border-line">
        {tabs.map((item) => {
          const count =
            item.key === "risks"
              ? contract.findings.length
              : item.key === "negotiation"
                ? critical + high
                : undefined;
          return (
            <button
              key={item.key}
              onClick={() => setTab(item.key)}
              className={clsx(
                "relative shrink-0 pb-3 pt-1 text-[11.5px] transition",
                tab === item.key
                  ? "font-medium text-ink"
                  : "text-slate hover:text-ink",
              )}
            >
              {t(item.labelKey)}
              {count !== undefined && (
                <span className="ml-1.5 font-mono text-[8px] text-slate">{count}</span>
              )}
              {tab === item.key && <span className="absolute inset-x-0 -bottom-px h-0.5 bg-seal" />}
            </button>
          );
        })}
      </div>

      {tab === "risks" && (
        <div className="grid border border-line xl:grid-cols-[272px_1fr_350px]">
          {/* Finding list */}
          <aside className="border-b border-line xl:border-b-0 xl:border-r">
            <div className="flex items-center justify-between border-b border-line px-3 py-3">
              <span className="font-mono text-[8px] uppercase tracking-[0.16em] text-slate">
                Annotations / {contract.findings.length}
              </span>
              <span className="font-mono text-[8px] text-slate">severity ↓</span>
            </div>
            <div className="flex flex-wrap gap-1 border-b border-line px-3 py-2">
              {(["all", "critical", "high", "medium", "low"] as const).map((key) => (
                <button
                  key={key}
                  onClick={() => setSeverityFilter(key)}
                  className={clsx(
                    "border px-1.5 py-0.5 font-mono text-[7.5px] uppercase tracking-wider transition",
                    severityFilter === key
                      ? "border-ink bg-ink text-paper"
                      : "border-line text-slate hover:border-ink/40 hover:text-ink",
                  )}
                >
                  {key === "all" ? t("detail.all") : t(`risk.${key}`)}
                </button>
              ))}
            </div>
            <div className="max-h-[760px] overflow-y-auto">
              {filteredFindings.map((finding) => {
                const clause = clauseOf(finding);
                const active = selected?.id === finding.id;
                return (
                  <button
                    key={finding.id}
                    onClick={() => setSelectedId(finding.id)}
                    className={clsx(
                      "flex w-full items-start gap-2.5 border-b border-line/60 border-l-2 px-3 py-3 text-left transition",
                      active
                        ? "border-l-seal bg-paper-2/70"
                        : "border-l-transparent hover:bg-paper/60",
                    )}
                  >
                    <span className={clsx("mt-1 h-1.5 w-1.5 shrink-0", severityBg[finding.severity])} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[10.5px] font-medium leading-5 text-ink/80">
                        {finding.title}
                      </span>
                      <span className="mt-1 flex items-center gap-1.5 font-mono text-[7.5px] uppercase tracking-wider text-slate">
                        {clause ? clauseRef(clause) : "全文"}
                        <span className="h-2 w-px bg-line" />
                        {Math.round(finding.confidence * 100)}%
                        {finding.status !== "open" && (
                          <span className="text-moss">
                            · {finding.status === "resolved" ? (lang === "en" ? "Resolved" : "已解决") : (lang === "en" ? "Ignored" : "已忽略")}
                          </span>
                        )}
                      </span>
                    </span>
                    <ChevronRight
                      size={11}
                      className={clsx("mt-1 shrink-0", active ? "text-seal" : "text-slate/25")}
                    />
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Document */}
          <section className="min-w-0 border-b border-line xl:border-b-0">
            <div className="flex items-center justify-between border-b border-line px-4 py-3 sm:px-6">
              <span className="font-mono text-[8px] uppercase tracking-[0.16em] text-slate">
                Contract text / {contract.clauses.length} clauses
              </span>
              <span className="font-mono text-[8px] text-slate">
                {contract.contract_type}
              </span>
            </div>
            <div className="max-h-[760px] overflow-y-auto bg-paper-3 px-4 py-4 sm:px-7 sm:py-6">
              <DocumentBody
                contract={contract}
                findings={sortedFindings}
                onSelect={(finding) => setSelectedId(finding.id)}
              />
            </div>
          </section>

          {/* Annotation detail */}
          <aside className="min-w-0">
            {selected ? (
              <div className="max-h-[760px] overflow-y-auto">
                <div className="border-b border-line px-4 py-4 sm:px-5">
                  <div className="flex items-center gap-2">
                    <Sev severity={selected.severity} />
                    <span className="font-mono text-[7.5px] uppercase tracking-wider text-slate">
                      {selected.rule_id}
                    </span>
                    <span className="ml-auto font-mono text-[7.5px] uppercase tracking-wider text-slate">
                      {Math.round(selected.confidence * 100)}%
                    </span>
                  </div>
                  <h2 className="mt-2 font-display text-[18px] font-semibold leading-6">
                    {selected.title}
                  </h2>
                  <div className="mt-1 font-mono text-[8px] uppercase tracking-wider text-slate">
                    {selectedClause ? clauseLabel(selectedClause) : "适用于合同全文"}
                  </div>
                  <div className="mt-2 flex items-center gap-3 font-mono text-[7.5px] uppercase tracking-wider">
                    <span className="text-slate">{t("detail.confidence")} {Math.round(selected.confidence * 100)}%</span>
                    <span
                      className={
                        selected.grounding_score >= 0.8
                          ? "text-moss"
                          : selected.grounding_score >= 0.55
                            ? "text-ochre"
                            : "text-seal"
                      }
                    >
                      {t("detail.evidence")} {Math.round((selected.grounding_score ?? 0) * 100)}%
                    </span>
                    {similar.length > 0 && (
                      <span className="text-ochre">· {similar.length} {t("detail.precedents")}</span>
                    )}
                  </div>
                </div>

                <div className="space-y-5 px-4 py-4 sm:px-5">
                  <section>
                    <div className="rule-label">{t("detail.riskNote")}</div>
                    <p className="mt-1.5 text-[10.5px] leading-5 text-ink/65">
                      {selected.description}
                    </p>
                  </section>

                  <section>
                    <div className="flex items-center justify-between">
                      <div className="rule-label">{t("detail.evidenceQuote")}</div>
                      {selectedClause && (
                        <button
                          onClick={() => setTab("document")}
                          className="font-mono text-[7.5px] uppercase tracking-wider text-slate hover:text-ink"
                        >
                          {t("detail.locate")}
                        </button>
                      )}
                    </div>
                    <blockquote className="mt-1.5 border-l border-seal/50 bg-seal/[0.035] px-2.5 py-2 font-display text-[10.5px] leading-5 text-ink/65">
                      “{selected.evidence}”
                    </blockquote>
                  </section>

                  <section className="border border-moss/25 bg-moss/[0.035] p-3">
                    <div className="flex items-center justify-between">
                      <div className="rule-label text-moss">{t("detail.suggestion")}</div>
                      <button
                        onClick={() => copy(selected.suggestion, "修订建议已复制")}
                        className="inline-flex items-center gap-1 font-mono text-[7.5px] uppercase tracking-wider text-moss hover:underline"
                      >
                        <Copy size={9} />
                        {t("detail.copy")}
                      </button>
                    </div>
                    <p className="mt-1.5 font-display text-[10.5px] leading-5 text-ink/70">
                      {selected.suggestion}
                    </p>
                  </section>

                  <section>
                    <div className="flex items-center justify-between">
                      <div className="rule-label">{t("detail.similar")}</div>
                      <span className="font-mono text-[7px] uppercase tracking-wider text-slate">
                        {similarLoading ? "searching" : `${similar.length} found`}
                      </span>
                    </div>
                    <div className="mt-1.5 space-y-1.5">
                      {similar.map((item) => (
                        <Link
                          key={`${item.contract_id}-${item.clause_id}`}
                          to={`/app/contracts/${item.contract_id}`}
                          className="block border border-line bg-paper/50 p-2 transition hover:border-ink/30 hover:bg-paper"
                        >
                          <div className="flex items-center gap-2 font-mono text-[7px] uppercase tracking-wider text-slate">
                            <span className="text-seal">
                              {Math.round(item.similarity * 100)}% match
                            </span>
                            <span className="truncate">{item.contract_title}</span>
                            <span
                              className={
                                item.risk_level === "critical"
                                  ? "ml-auto text-seal"
                                  : item.risk_level === "high"
                                    ? "ml-auto text-amber"
                                    : item.risk_level === "medium"
                                      ? "ml-auto text-ochre"
                                      : "ml-auto text-moss"
                              }
                            >
                              {item.risk_score}
                            </span>
                          </div>
                          <div className="mt-1 text-[9px] font-medium">
                            第 {item.clause_index} 条 ·{" "}
                            {item.heading.replace(/^第[一二三四五六七八九十百零〇\d]+条\s*/, "")}
                          </div>
                          <div className="mt-0.5 line-clamp-2 font-display text-[9px] leading-4 text-ink/60">
                            {item.text}
                          </div>
                        </Link>
                      ))}
                      {!similarLoading && similar.length === 0 && (
                        <div className="border border-dashed border-line px-2 py-2 text-[8.5px] text-slate">
                          {t("detail.noSimilar")}
                        </div>
                      )}
                    </div>
                  </section>

                  <div className="grid gap-3">
                    <section className="border-l-2 border-ochre/60 pl-3">
                      <div className="rule-label">{t("detail.negotiation")}</div>
                      <p className="mt-1 text-[10px] leading-5 text-ink/65">{selected.negotiation}</p>
                    </section>
                    <section className="border-l-2 border-seal/60 pl-3">
                      <div className="rule-label text-seal">{t("detail.fallback")}</div>
                      <p className="mt-1 text-[10px] leading-5 text-ink/65">{selected.fallback}</p>
                    </section>
                  </div>

                  <div className="border-t border-line pt-3">
                    <div className="font-mono text-[7.5px] uppercase tracking-wider text-slate">
                      {selected.legal_basis || "—"}
                    </div>
                    <div className="mt-2 flex items-center justify-end gap-2">
                      <button
                        onClick={() => updateFinding(selected, "ignored")}
                        className="border border-line px-2.5 py-1.5 text-[9.5px] text-slate transition hover:border-ink/30 hover:text-ink"
                      >
                        {t("detail.ignore")}
                      </button>
                      <button
                        onClick={() => updateFinding(selected, "resolved")}
                        className="inline-flex items-center gap-1 bg-moss px-2.5 py-1.5 text-[9.5px] font-medium text-white transition hover:bg-[#264d42]"
                      >
                        <Check size={10} />
                        {t("detail.resolve")}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="px-4 py-12 text-center text-[10.5px] text-slate">
                {t("detail.noAnnotations")}
              </div>
            )}
          </aside>
        </div>
      )}

      {tab === "document" && (
        <div className="border border-line">
          <div className="flex items-center justify-between border-b border-line px-4 py-3 sm:px-6">
            <span className="font-mono text-[8px] uppercase tracking-[0.16em] text-slate">
              Full contract / {contract.clauses.length} clauses
            </span>
            <span className="font-mono text-[8px] uppercase tracking-wider text-slate">
              {contract.file_name}
            </span>
          </div>
          <div className="mx-auto max-w-[820px] bg-paper-3 px-5 py-8 sm:px-10 sm:py-10">
            <div className="border-b border-line pb-5">
              <div className="font-mono text-[8px] uppercase tracking-[0.18em] text-slate">
                Contract file
              </div>
              <h2 className="mt-2 font-display text-[22px] font-semibold">{contract.title}</h2>
              <div className="mt-2 font-mono text-[8px] text-slate">
                {contract.counterparty || "未填写相对方"} / {contract.contract_type}
              </div>
            </div>
            <div className="mt-2">
              <DocumentBody
                contract={contract}
                findings={sortedFindings}
                onSelect={(finding) => {
                  setSelectedId(finding.id);
                  setTab("risks");
                }}
              />
            </div>
          </div>
        </div>
      )}

      {tab === "negotiation" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3 border-y border-line py-4">
            <div>
              <div className="rule-label">Negotiation sheet</div>
              <h2 className="mt-1.5 font-display text-[22px] font-semibold">{t("detail.warCard")}</h2>
              <p className="mt-1 text-[10.5px] text-slate">{t("detail.warCardNote")}</p>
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
              className="btn-ghost"
            >
              <Copy size={12} />
              {t("detail.copyAll")}
            </button>
          </div>

          <div className="border-t border-line">
            {sortedFindings
              .filter((item) => ["critical", "high"].includes(item.severity))
              .map((finding, index) => {
                const clause = clauseOf(finding);
                return (
                  <div key={finding.id} className="border-b border-line py-5">
                    <div className="grid gap-4 lg:grid-cols-[40px_1fr]">
                      <div className="font-mono text-[9px] text-seal">
                        {String(index + 1).padStart(2, "0")}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Sev severity={finding.severity} />
                          <h3 className="font-display text-[15px] font-semibold">{finding.title}</h3>
                          <span className="ml-auto font-mono text-[8px] text-slate">
                            {clause ? clauseRef(clause) : "全文"}
                          </span>
                        </div>
                        <div className="mt-3 grid gap-4 lg:grid-cols-3">
                          <div>
                            <div className="rule-label text-moss">{t("detail.suggestion")}</div>
                            <p className="mt-1 font-display text-[10px] leading-5 text-ink/65">
                              {finding.suggestion}
                            </p>
                          </div>
                          <div>
                            <div className="rule-label">{t("detail.negotiation")}</div>
                            <p className="mt-1 font-display text-[10px] leading-5 text-ink/65">
                              {finding.negotiation}
                            </p>
                          </div>
                          <div>
                            <div className="rule-label text-seal">{t("detail.fallback")}</div>
                            <p className="mt-1 font-display text-[10px] leading-5 text-ink/65">
                              {finding.fallback}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {tab === "chat" && (
        <div className="grid gap-5 lg:grid-cols-[1fr_260px]">
          <div id="chat-panel" className="flex min-h-[560px] flex-col border border-line bg-paper-3">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <div>
                <div className="text-[11.5px] font-semibold">{t("detail.chatTitle")}</div>
                <div className="mt-0.5 font-mono text-[7.5px] uppercase tracking-wider text-slate">
                  Answers grounded in this contract
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 font-mono text-[7.5px] uppercase tracking-wider text-moss">
                <span className="h-1.5 w-1.5 bg-moss" />
                online
              </span>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
              {messages.length === 0 && (
                <div className="border border-line bg-paper px-4 py-3">
                  <div className="text-[10.5px] font-medium">{t("detail.chatHello")}</div>
                  <p className="mt-1 text-[10px] leading-5 text-slate">
                    我已读完《{contract.title}》，共 {contract.clauses.length} 条，识别{" "}
                    {contract.findings.length} 项风险。你可以直接问我：
                  </p>
                </div>
              )}

              {messages.map((message) => (
                <div
                  key={message.id}
                  className={clsx("flex gap-2.5", message.role === "user" && "flex-row-reverse")}
                >
                  <div
                    className={clsx(
                      "flex h-6 w-6 shrink-0 items-center justify-center font-display text-[9px] font-semibold",
                      message.role === "user"
                        ? "bg-ink text-paper"
                        : "border border-seal text-seal",
                    )}
                  >
                    {message.role === "user" ? "你" : "契"}
                  </div>
                  <div
                    className={clsx(
                      "max-w-[86%] px-3.5 py-2.5",
                      message.role === "user"
                        ? "bg-ink text-paper"
                        : "border border-line bg-paper",
                    )}
                  >
                    {message.role === "user" ? (
                      <p className="text-[10.5px] leading-5">{message.content}</p>
                    ) : (
                      <RichText content={message.content} className="text-[10.5px]" />
                    )}
                    {message.citations?.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1 border-t border-line pt-2">
                        {message.citations.slice(0, 4).map((citation, index) => (
                          <button
                            key={`${message.id}-${index}`}
                            onClick={() => {
                              const clause = contract.clauses.find(
                                (item) => item.id === citation.clause_id,
                              );
                              if (!clause) return;
                              const finding = sortedFindings.find(
                                (item) => item.clause_id === clause.id,
                              );
                              if (finding) {
                                setSelectedId(finding.id);
                                setTab("risks");
                              }
                            }}
                            title={`引用校验：${citation.verified ? "通过" : "待核验"} · BM25 相关度 ${(citation.relevance ?? 0).toFixed(2)}`}
                            className="inline-flex items-center gap-1 border border-line px-1.5 py-0.5 font-mono text-[7.5px] text-slate transition hover:border-ink/40 hover:text-ink"
                          >
                            <span className={citation.verified ? "text-moss" : "text-seal"}>
                              {citation.verified ? "✓" : "!"}
                            </span>
                            {citation.clause_index > 0 ? `第${citation.clause_index}条` : "首部"}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {sending && (
                <div className="flex gap-2.5">
                  <div className="flex h-6 w-6 items-center justify-center border border-seal font-display text-[9px] text-seal">
                    契
                  </div>
                  <div className="flex items-center gap-1 border border-line bg-paper px-3.5 py-2.5">
                    <span className="h-1 w-1 animate-bounce bg-seal [animation-delay:-0.2s]" />
                    <span className="h-1 w-1 animate-bounce bg-seal [animation-delay:-0.1s]" />
                    <span className="h-1 w-1 animate-bounce bg-seal" />
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <div className="border-t border-line p-3">
              <div className="flex items-end gap-2 border border-line bg-paper px-2 py-2">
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
                  placeholder={t("detail.chatPlaceholder")}
                  className="max-h-28 min-h-[42px] flex-1 resize-none bg-transparent px-1.5 py-1 text-[10.5px] leading-5 outline-none placeholder:text-slate/60"
                />
                <button
                  onClick={() => void sendQuestion()}
                  disabled={!question.trim() || sending}
                  className="flex h-7 w-7 shrink-0 items-center justify-center bg-seal text-paper transition hover:bg-seal-dark disabled:opacity-40"
                >
                  <Send size={12} />
                </button>
              </div>
              <div className="mt-1.5 px-1 font-mono text-[7.5px] uppercase tracking-wider text-slate">
                {t("detail.chatDisclaimer")}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="border border-line bg-paper-3 p-4">
              <div className="rule-label">Suggested questions</div>
              <div className="mt-2 divide-y divide-line/60">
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
                    className="block w-full py-2 text-left text-[10px] leading-5 text-ink/70 transition hover:text-seal"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
            <div className="border-l-2 border-seal pl-3">
              <div className="rule-label text-seal">Grounded answers</div>
              <p className="mt-1.5 text-[9.5px] leading-5 text-slate">
                每个回答都会标注原文条款；点击条款编号可跳转到批注详情。
              </p>
            </div>
          </div>
        </div>
      )}

      {tab === "compare" && (
        <div className="space-y-5">
          <div className="border-y border-line py-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="rule-label">Version diff</div>
                <h2 className="mt-1.5 font-display text-[22px] font-semibold">版本对比</h2>
                <p className="mt-1 text-[10.5px] text-slate">
                  对比同一相对方的两个版本，确认风险是否真正被修订。
                </p>
              </div>
              {compare && (
                <div className="flex items-center gap-2 font-mono text-[8px] uppercase tracking-wider text-slate">
                  <span>baseline {compare.baseline.version}</span>
                  <span className="border border-moss/40 px-1.5 py-0.5 text-moss">
                    score {compare.score_delta >= 0 ? "+" : ""}
                    {compare.score_delta}
                  </span>
                </div>
              )}
            </div>
          </div>

          {compareLoading && (
            <div className="flex items-center justify-center border border-line py-16 text-[10.5px] text-slate">
              <Loader2 size={14} className="mr-2 animate-spin" />
              正在对比两个版本…
            </div>
          )}

          {!compareLoading && !compare && (
            <div className="border border-line py-14 text-center text-[10.5px] text-slate">
              暂无可对比的历史版本。上传一份修订版后即可自动对比。
            </div>
          )}

          {compare && (
            <>
              <div className="grid border border-line md:grid-cols-[1fr_120px_1fr]">
                <div className="p-5">
                  <div className="rule-label">Current version</div>
                  <div className="mt-1 text-[12px] font-semibold">{compare.current.version}</div>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="font-display text-[36px] font-semibold text-moss">
                      {compare.current.risk_score}
                    </span>
                    <span className="font-mono text-[8px] text-slate">/ 100</span>
                  </div>
                  <div className="mt-1 text-[9.5px] text-slate">
                    {compare.current.finding_count} 项风险
                  </div>
                </div>

                <div className="flex flex-col items-center justify-center border-y border-line py-4 md:border-x md:border-y-0">
                  <div className="rule-label">Delta</div>
                  <div
                    className={clsx(
                      "mt-1 font-display text-[26px] font-semibold",
                      compare.score_delta >= 0 ? "text-moss" : "text-seal",
                    )}
                  >
                    {compare.score_delta >= 0 ? "+" : ""}
                    {compare.score_delta}
                  </div>
                  <ArrowRight size={14} className="mt-1 text-slate/40" />
                </div>

                <div className="p-5">
                  <div className="rule-label">Baseline</div>
                  <div className="mt-1 text-[12px] font-semibold">{compare.baseline.version}</div>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="font-display text-[36px] font-semibold text-seal">
                      {compare.baseline.risk_score}
                    </span>
                    <span className="font-mono text-[8px] text-slate">/ 100</span>
                  </div>
                  <div className="mt-1 text-[9.5px] text-slate">
                    {compare.baseline.finding_count} 项风险
                  </div>
                </div>
              </div>

              {compare.clause_changes && (
                <div className="border border-line">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
                    <div>
                      <div className="rule-label">Clause-level semantic diff</div>
                      <div className="mt-0.5 text-[10px] text-slate">
                        {t("detail.changesByText")}
                      </div>
                    </div>
                    <div className="flex gap-3 font-mono text-[8px] uppercase tracking-wider text-slate">
                      <span className="text-moss">+{compare.clause_changes.summary.added} added</span>
                      <span className="text-amber">~{compare.clause_changes.summary.modified} modified</span>
                      <span className="text-seal">−{compare.clause_changes.summary.removed} removed</span>
                    </div>
                  </div>
                  <div className="grid md:grid-cols-3">
                    <div className="p-4">
                      <div className="font-mono text-[8px] uppercase tracking-wider text-amber">
                        {t("detail.modified")} · {compare.clause_changes.summary.modified}
                      </div>
                      <div className="mt-2 space-y-2">
                        {compare.clause_changes.modified.slice(0, 5).map((item) => (
                          <div
                            key={`mod-${item.before_index}-${item.after_index}`}
                            className="border-l border-line pl-2 text-[9px] leading-5 text-ink/65"
                          >
                            <div className="truncate">
                              {item.before_heading} → {item.after_heading}
                            </div>
                            <div className="font-mono text-[7px] text-slate">
                              similarity {Math.round(item.similarity * 100)}%
                            </div>
                          </div>
                        ))}
                        {compare.clause_changes.modified.length === 0 && (
                          <div className="text-[9px] text-slate">无</div>
                        )}
                      </div>
                    </div>

                    <div className="border-t border-line p-4 md:border-l md:border-t-0">
                      <div className="font-mono text-[8px] uppercase tracking-wider text-moss">
                        {t("detail.added")} · {compare.clause_changes.summary.added}
                      </div>
                      <div className="mt-2 space-y-2">
                        {compare.clause_changes.added.slice(0, 5).map((item) => (
                          <div
                            key={`add-${item.after_index}`}
                            className="border-l border-line pl-2 text-[9px] leading-5 text-ink/65"
                          >
                            <div className="truncate">{item.after_heading}</div>
                          </div>
                        ))}
                        {compare.clause_changes.added.length === 0 && (
                          <div className="text-[9px] text-slate">无</div>
                        )}
                      </div>
                    </div>

                    <div className="border-t border-line p-4 md:border-l md:border-t-0">
                      <div className="font-mono text-[8px] uppercase tracking-wider text-seal">
                        {t("detail.removed")} · {compare.clause_changes.summary.removed}
                      </div>
                      <div className="mt-2 space-y-2">
                        {compare.clause_changes.removed.slice(0, 5).map((item) => (
                          <div
                            key={`del-${item.before_index}`}
                            className="border-l border-line pl-2 text-[9px] leading-5 text-ink/65"
                          >
                            <div className="truncate">{item.before_heading}</div>
                          </div>
                        ))}
                        {compare.clause_changes.removed.length === 0 && (
                          <div className="text-[9px] text-slate">无</div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid gap-0 border border-line md:grid-cols-3">
                {[
                  { title: "已解决", items: compare.resolved, tone: "text-moss", dot: "bg-moss" },
                  { title: "仍存在", items: compare.remaining, tone: "text-amber", dot: "bg-amber" },
                  { title: "新引入", items: compare.introduced, tone: "text-seal", dot: "bg-seal" },
                ].map((group, index) => (
                  <div
                    key={group.title}
                    className={clsx("p-4", index > 0 && "border-t border-line md:border-l md:border-t-0")}
                  >
                    <div className={clsx("font-mono text-[8px] uppercase tracking-wider", group.tone)}>
                      {group.title} · {group.items.length}
                    </div>
                    <div className="mt-2 space-y-1.5">
                      {group.items.length === 0 && <div className="text-[9.5px] text-slate">无</div>}
                      {group.items.map((item) => (
                        <div
                          key={item.rule_id}
                          className="flex items-start gap-1.5 text-[9.5px] leading-5 text-ink/70"
                        >
                          <span className={clsx("mt-2 h-1 w-1 shrink-0", group.dot)} />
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
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-[70] -translate-x-1/2 border border-ink bg-ink px-3.5 py-2 text-[10.5px] text-paper">
          {toast}
        </div>
      )}
    </div>
  );
}
