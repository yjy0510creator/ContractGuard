import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import clsx from "clsx";
import { ArrowUpRight, FilePlus2, Search } from "lucide-react";
import { api } from "../lib/api";
import type { ContractListItem, RiskLevel } from "../lib/types";
import { UploadDialog } from "../components/UploadDialog";
import { formatDate } from "../lib/format";
import { useI18n } from "../lib/i18n";

const filters = [
  { key: "all", labelKey: "common.all" },
  { key: "high", labelKey: "common.highRisk" },
  { key: "completed", labelKey: "common.completed" },
  { key: "analyzing", labelKey: "common.analyzing" },
];

const riskText: Record<RiskLevel, string> = {
  critical: "text-seal",
  high: "text-amber",
  medium: "text-ochre",
  low: "text-moss",
};

const riskBg: Record<RiskLevel, string> = {
  critical: "bg-seal",
  high: "bg-amber",
  medium: "bg-ochre",
  low: "bg-moss",
};

export function Contracts() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const [contracts, setContracts] = useState<ContractListItem[]>([]);
  const [samples, setSamples] = useState<
    { contract_id: number; title: string; risk_score: number; risk_level: string }[]
  >([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [uploadOpen, setUploadOpen] = useState(false);

  useEffect(() => {
    Promise.all([api.contracts(), api.samples()])
      .then(([items, sampleItems]) => {
        setContracts(items);
        setSamples(sampleItems);
      })
      .finally(() => setLoading(false));
  }, []);

  const visible = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return contracts.filter((contract) => {
      if (keyword) {
        const haystack = `${contract.title} ${contract.counterparty}`.toLowerCase();
        if (!haystack.includes(keyword)) return false;
      }
      if (filter === "high") return ["high", "critical"].includes(contract.risk_level);
      if (filter === "completed") return contract.status === "completed";
      if (filter === "analyzing") return contract.status !== "completed";
      return true;
    });
  }, [contracts, query, filter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="rule-label">{t("contracts.kicker", { count: contracts.length })}</div>
          <h1 className="mt-2 font-display text-[32px] font-semibold tracking-[-0.03em] sm:text-[38px]">
            {t("contracts.title")}
          </h1>
          <p className="mt-1.5 text-[11.5px] text-slate">{t("contracts.subtitle")}</p>
        </div>
        <button onClick={() => setUploadOpen(true)} className="btn-seal">
          <FilePlus2 size={13} />
          {t("common.newReview")}
        </button>
      </div>

      {samples.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-y border-line py-3">
          <span className="font-mono text-[8px] uppercase tracking-[0.16em] text-seal">
            {t("contracts.samples")}
          </span>
          {samples.slice(0, 3).map((sample) => (
            <button
              key={sample.contract_id}
              onClick={() => navigate(`/app/contracts/${sample.contract_id}`)}
              className="group inline-flex items-center gap-1.5 text-[10px] text-slate transition hover:text-ink"
            >
              <span className="max-w-[220px] truncate">{sample.title}</span>
              <span className="font-mono text-[9px] text-seal">{sample.risk_score}</span>
              <ArrowUpRight size={10} className="opacity-0 transition group-hover:opacity-100" />
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-3 border-b border-line pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-5">
          {filters.map((item) => {
            const count =
              item.key === "all"
                ? contracts.length
                : item.key === "high"
                  ? contracts.filter((contract) => ["high", "critical"].includes(contract.risk_level)).length
                  : item.key === "completed"
                    ? contracts.filter((contract) => contract.status === "completed").length
                    : contracts.filter((contract) => contract.status !== "completed").length;
            return (
              <button
                key={item.key}
                onClick={() => setFilter(item.key)}
                className={clsx(
                  "relative pb-2 text-[11px] transition",
                  filter === item.key ? "font-medium text-ink" : "text-slate hover:text-ink",
                )}
              >
                {t(item.labelKey)}
                <span className="ml-1 font-mono text-[8px] text-slate">{count}</span>
                {filter === item.key && <span className="absolute inset-x-0 -bottom-px h-0.5 bg-seal" />}
              </button>
            );
          })}
        </div>
        <div className="relative w-full sm:w-64">
          <Search
            size={12}
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate/60"
          />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("contracts.searchPlaceholder")}
            className="w-full border border-line bg-paper-3 py-2 pl-7 pr-3 text-[10.5px] outline-none transition placeholder:text-slate/60 focus:border-ink"
          />
        </div>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="h-14 animate-pulse border border-line bg-ink/[0.025]" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="border border-line py-20 text-center">
          <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-slate">
            {t("contracts.noFiles")}
          </div>
          <h3 className="mt-3 font-display text-[18px] font-semibold">{t("contracts.empty")}</h3>
          <p className="mt-1 text-[10.5px] text-slate">{t("contracts.emptyNote")}</p>
          <button onClick={() => setUploadOpen(true)} className="btn-seal mt-5">
            <FilePlus2 size={13} />
            {t("common.newReview")}
          </button>
        </div>
      ) : (
        <div className="border border-line">
          <div className="hidden grid-cols-[44px_1fr_120px_110px_86px_100px_24px] border-b border-line bg-paper-2/50 px-4 py-2.5 font-mono text-[7.5px] uppercase tracking-[0.14em] text-slate md:grid">
            <span>{t("contracts.tableNo")}</span>
            <span>{t("contracts.tableContract")}</span>
            <span>{t("contracts.tableType")}</span>
            <span>{t("contracts.tableRisk")}</span>
            <span>{t("contracts.tableFindings")}</span>
            <span>{t("contracts.tableUpdated")}</span>
            <span />
          </div>
          <div className="divide-y divide-line/70">
            {visible.map((contract, index) => (
              <button
                key={contract.id}
                onClick={() => navigate(`/app/contracts/${contract.id}`)}
                className="group grid w-full grid-cols-[1fr_auto] items-center gap-3 px-4 py-4 text-left transition hover:bg-paper/60 md:grid-cols-[44px_1fr_120px_110px_86px_100px_24px]"
              >
                <span className="hidden font-mono text-[8px] text-slate/60 md:block">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="min-w-0">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-[11.5px] font-medium">{contract.title}</span>
                    <span className="hidden shrink-0 border border-line px-1 py-0.5 font-mono text-[7px] text-slate sm:inline">
                      {contract.version_label}
                    </span>
                  </span>
                  <span className="mt-1 block truncate text-[9.5px] text-slate">
                    {contract.counterparty || t("common.noCounterparty")}
                  </span>
                </span>
                <span className="hidden text-[9.5px] text-slate md:block">{contract.contract_type}</span>
                <span className="hidden items-center gap-2 md:flex">
                  <span className={clsx("h-1.5 w-1.5", riskBg[contract.risk_level])} />
                  <span className={clsx("font-display text-[17px] font-semibold", riskText[contract.risk_level])}>
                    {contract.risk_score}
                  </span>
                  <span className="font-mono text-[7px] uppercase text-slate">
                    {t(`risk.${contract.risk_level}`)}
                  </span>
                </span>
                <span className="hidden font-mono text-[9px] text-slate md:block">
                  {contract.finding_count} {t("common.findings")}
                </span>
                <span className="hidden font-mono text-[8px] text-slate md:block">
                  {formatDate(contract.created_at)}
                </span>
                <span className="flex items-center justify-end gap-2 md:justify-start">
                  <span className="inline-flex items-center gap-1.5 md:hidden">
                    <span className={clsx("h-1.5 w-1.5", riskBg[contract.risk_level])} />
                    <span className={clsx("font-display text-[16px] font-semibold", riskText[contract.risk_level])}>
                      {contract.risk_score}
                    </span>
                  </span>
                  <ArrowUpRight
                    size={12}
                    className="text-slate/25 transition group-hover:text-ink"
                  />
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <UploadDialog open={uploadOpen} onClose={() => setUploadOpen(false)} />
    </div>
  );
}
