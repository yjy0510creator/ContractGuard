import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import clsx from "clsx";
import {
  ArrowUpRight,
  FilePlus2,
  FileText,
  Search,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { api } from "../lib/api";
import type { ContractListItem } from "../lib/types";
import { RiskBadge, StatusBadge } from "../components/Badges";
import { UploadDialog } from "../components/UploadDialog";
import { formatDate } from "../lib/format";

const filters = [
  { key: "all", label: "全部" },
  { key: "high", label: "高风险" },
  { key: "completed", label: "已完成" },
  { key: "analyzing", label: "审查中" },
];

export function Contracts() {
  const navigate = useNavigate();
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
          <div className="eyebrow">Contracts</div>
          <h1 className="mt-2 font-display text-[28px] font-semibold tracking-tight sm:text-[32px]">
            合同审查
          </h1>
          <p className="mt-1.5 text-[12px] text-slate">
            所有合同的风险评分、审查状态与关键结论，都在这里。
          </p>
        </div>
        <button onClick={() => setUploadOpen(true)} className="btn-primary">
          <FilePlus2 size={15} />
          审查新合同
        </button>
      </div>

      {samples.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-gold/20 bg-gold/[0.05] px-4 py-3">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#8A6A2F]">
            <Sparkles size={12} />
            快速体验
          </span>
          <span className="text-[11px] text-slate">用示例合同走一遍完整审查：</span>
          {samples.slice(0, 3).map((sample) => (
            <button
              key={sample.contract_id}
              onClick={() => navigate(`/app/contracts/${sample.contract_id}`)}
              className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-white/70 px-2.5 py-1 text-[10.5px] transition hover:border-gold/40 hover:bg-white"
            >
              <FileText size={11} className="text-slate" />
              <span className="max-w-[180px] truncate">{sample.title}</span>
              <span className="font-semibold tabular-nums text-[#8A6A2F]">
                {sample.risk_score}
              </span>
            </button>
          ))}
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-ink/[0.07] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-center gap-1 rounded-xl bg-ink/[0.035] p-1">
            {filters.map((item) => (
              <button
                key={item.key}
                onClick={() => setFilter(item.key)}
                className={clsx(
                  "rounded-lg px-3 py-1.5 text-[11px] font-medium transition",
                  filter === item.key
                    ? "bg-white text-ink shadow-sm"
                    : "text-slate hover:text-ink",
                )}
              >
                {item.label}
                <span className="ml-1 text-[9px] text-slate/60">
                  {item.key === "all"
                    ? contracts.length
                    : item.key === "high"
                      ? contracts.filter((c) => ["high", "critical"].includes(c.risk_level)).length
                      : item.key === "completed"
                        ? contracts.filter((c) => c.status === "completed").length
                        : contracts.filter((c) => c.status !== "completed").length}
                </span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate/60"
              />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="搜索合同名称或相对方"
                className="w-full rounded-xl border border-ink/10 bg-white/60 py-2 pl-8 pr-3 text-[11.5px] outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/15"
              />
            </div>
            <button
              className="rounded-xl border border-ink/10 p-2 text-slate transition hover:border-ink/25 hover:text-ink"
              title="更多筛选（演示）"
            >
              <SlidersHorizontal size={14} />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3 p-5">
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="h-16 animate-pulse rounded-xl bg-ink/[0.04]" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink/[0.04]">
              <FileText size={20} className="text-slate" />
            </div>
            <h3 className="mt-4 text-[14px] font-semibold">没有找到匹配的合同</h3>
            <p className="mt-1 text-[11px] text-slate">换个关键词，或上传一份新合同试试。</p>
            <button onClick={() => setUploadOpen(true)} className="btn-primary mt-5">
              <FilePlus2 size={14} />
              审查新合同
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse">
              <thead>
                <tr className="border-b border-ink/[0.06] text-left text-[10px] font-medium text-slate">
                  <th className="px-5 py-3 font-medium sm:px-6">合同 / 相对方</th>
                  <th className="px-3 py-3 font-medium">类型</th>
                  <th className="px-3 py-3 font-medium">风险评分</th>
                  <th className="px-3 py-3 font-medium">风险项</th>
                  <th className="px-3 py-3 font-medium">状态</th>
                  <th className="px-3 py-3 font-medium">创建时间</th>
                  <th className="px-5 py-3 font-medium sm:px-6" />
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/[0.05]">
                {visible.map((contract) => (
                  <tr
                    key={contract.id}
                    onClick={() => navigate(`/app/contracts/${contract.id}`)}
                    className="group cursor-pointer transition hover:bg-gold/[0.035]"
                  >
                    <td className="px-5 py-4 sm:px-6">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ink/[0.04] text-ink/45">
                          <FileText size={15} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="max-w-[260px] truncate text-[12.5px] font-medium">
                              {contract.title}
                            </span>
                            <span className="shrink-0 rounded bg-ink/[0.05] px-1.5 py-0.5 text-[8.5px] text-slate">
                              {contract.version_label}
                            </span>
                          </div>
                          <div className="mt-1 max-w-[260px] truncate text-[10.5px] text-slate">
                            {contract.counterparty || "未填写相对方"}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-4">
                      <span className="rounded-full border border-ink/10 px-2 py-0.5 text-[10px] text-slate">
                        {contract.contract_type}
                      </span>
                    </td>
                    <td className="px-3 py-4">
                      <div className="flex items-center gap-2">
                        <span className="w-7 text-right font-display text-[15px] font-semibold tabular-nums">
                          {contract.risk_score}
                        </span>
                        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-ink/[0.07]">
                          <div
                            className={clsx(
                              "h-full rounded-full",
                              contract.risk_level === "critical"
                                ? "bg-rust"
                                : contract.risk_level === "high"
                                  ? "bg-amber"
                                  : contract.risk_level === "medium"
                                    ? "bg-gold"
                                    : "bg-moss",
                            )}
                            style={{ width: `${contract.risk_score}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-4">
                      <span className="text-[12px] tabular-nums">{contract.finding_count}</span>
                      {contract.critical_count > 0 && (
                        <span className="ml-1 text-[10px] text-rust">
                          · {contract.critical_count} 极高
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-4">
                      <StatusBadge status={contract.status} />
                    </td>
                    <td className="px-3 py-4 text-[11px] text-slate">
                      {formatDate(contract.created_at)}
                    </td>
                    <td className="px-5 py-4 sm:px-6">
                      <div className="flex items-center justify-end gap-2">
                        <RiskBadge
                          level={contract.risk_level}
                          className="scale-90 whitespace-nowrap"
                        />
                        <ArrowUpRight
                          size={14}
                          className="text-ink/20 transition group-hover:text-ink/60"
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <UploadDialog open={uploadOpen} onClose={() => setUploadOpen(false)} />
    </div>
  );
}
