import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, ArrowUpRight, FilePlus2 } from "lucide-react";
import { api } from "../lib/api";
import type { DashboardSummary, RiskLevel } from "../lib/types";
import { useSession } from "../lib/session";
import { StatusBadge } from "../components/Badges";
import { UploadDialog } from "../components/UploadDialog";
import { formatDate, riskLabels } from "../lib/format";

const riskColor: Record<RiskLevel, string> = {
  critical: "bg-seal",
  high: "bg-amber",
  medium: "bg-ochre",
  low: "bg-moss",
};

const riskText: Record<RiskLevel, string> = {
  critical: "text-seal",
  high: "text-amber",
  medium: "text-ochre",
  low: "text-moss",
};

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 6) return "夜深了";
  if (hour < 12) return "上午好";
  if (hour < 18) return "下午好";
  return "晚上好";
}

export function Dashboard() {
  const user = useSession();
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);

  useEffect(() => {
    api
      .dashboard()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : "加载失败"));
  }, []);

  if (!data) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-56 animate-pulse bg-ink/[0.06]" />
        <div className="h-24 animate-pulse border border-line bg-ink/[0.03]" />
        <div className="h-80 animate-pulse border border-line bg-ink/[0.03]" />
        {error && <div className="text-[11px] text-seal">{error}</div>}
      </div>
    );
  }

  const totalRisk = Object.values(data.risk_distribution).reduce((sum, value) => sum + value, 0);
  const now = new Date();
  const date = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, "0")}.${String(
    now.getDate(),
  ).padStart(2, "0")}`;
  const maxTrend = Math.max(1, ...data.trend.map((item) => item.count));

  return (
    <div className="space-y-7">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <div className="rule-label">Review desk / {date}</div>
          <h1 className="mt-2 font-display text-[32px] font-semibold tracking-[-0.03em] sm:text-[38px]">
            审查台
          </h1>
          <p className="mt-1.5 text-[11.5px] text-slate">
            {greeting()}，{user.name.slice(0, 1)}总。今天先处理 {data.high_risk_count} 份高风险合同。
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/app/contracts" className="btn-ghost">
            全部合同
          </Link>
          <button onClick={() => setUploadOpen(true)} className="btn-seal">
            <FilePlus2 size={13} />
            审查新合同
          </button>
        </div>
      </div>

      {/* Ledger strip */}
      <section className="grid grid-cols-2 border-y border-line lg:grid-cols-4">
        {[
          ["合同总数", data.total_contracts, "份", `已完成 ${data.completed_contracts} 份`],
          ["平均风险分", data.avg_risk_score, "/ 100", "分数越低，风险越高"],
          ["高风险合同", data.high_risk_count, "份", `${data.critical_findings} 项极高风险`],
          [
            "预计节省工时",
            data.estimated_hours_saved,
            "小时",
            `平均审查 ${data.avg_analysis_seconds < 1 ? "<1" : data.avg_analysis_seconds}s`,
          ],
        ].map(([label, value, unit, note], index) => (
          <div
            key={String(label)}
            className={`px-0 py-4 lg:px-6 lg:py-5 ${
              index > 0 ? "lg:border-l lg:border-line" : ""
            } ${index % 2 === 1 ? "border-l border-line pl-4 lg:pl-6" : ""}`}
          >
            <div className="rule-label">{label}</div>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <span className="font-display text-[30px] font-semibold leading-none tracking-tight">
                {value}
              </span>
              <span className="font-mono text-[9px] text-slate">{unit}</span>
            </div>
            <div className="mt-1.5 text-[9.5px] text-slate">{note}</div>
          </div>
        ))}
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.55fr_0.95fr]">
        <div className="space-y-6">
          {/* Queue */}
          <section className="panel">
            <div className="flex items-center justify-between border-b border-line px-4 py-3.5 sm:px-5">
              <div>
                <div className="text-[12px] font-semibold">审查队列</div>
                <div className="mt-0.5 text-[9.5px] text-slate">按创建时间排序 / 点击进入审阅</div>
              </div>
              <Link
                to="/app/contracts"
                className="inline-flex items-center gap-1 font-mono text-[8px] uppercase tracking-wider text-slate hover:text-ink"
              >
                All files
                <ArrowRight size={11} />
              </Link>
            </div>
            <div className="divide-y divide-line/70">
              {data.recent_contracts.map((contract, index) => (
                <button
                  key={contract.id}
                  onClick={() => navigate(`/app/contracts/${contract.id}`)}
                  className="group grid w-full grid-cols-[24px_1fr_auto] items-center gap-3 px-4 py-3.5 text-left transition hover:bg-paper/60 sm:grid-cols-[24px_1fr_92px_96px_24px] sm:px-5"
                >
                  <span className="font-mono text-[8px] text-slate/60">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-[12px] font-medium">{contract.title}</span>
                      <span className="hidden shrink-0 border border-line px-1 py-0.5 font-mono text-[7px] uppercase tracking-wider text-slate sm:inline">
                        {contract.version_label}
                      </span>
                    </span>
                    <span className="mt-1 flex items-center gap-2 text-[9.5px] text-slate">
                      <span className="truncate">{contract.counterparty || "未填写相对方"}</span>
                      <span className="h-2 w-px bg-line" />
                      <span>{formatDate(contract.created_at)}</span>
                      <span className="hidden sm:inline">
                        <StatusBadge status={contract.status} />
                      </span>
                    </span>
                  </span>
                  <span className="hidden items-center gap-2 sm:flex">
                    <span className="font-mono text-[10px] tabular-nums text-slate">
                      {contract.finding_count} 项
                    </span>
                  </span>
                  <span className="hidden items-center justify-end gap-2 sm:flex">
                    <span className={`font-display text-[19px] font-semibold ${riskText[contract.risk_level]}`}>
                      {contract.risk_score}
                    </span>
                    <span className="h-7 w-px bg-line" />
                    <span className={`h-1.5 w-1.5 ${riskColor[contract.risk_level]}`} />
                  </span>
                  <ArrowUpRight
                    size={12}
                    className="text-slate/30 transition group-hover:text-ink"
                  />
                </button>
              ))}
            </div>
          </section>

          {/* Trend */}
          <section className="panel p-4 sm:p-5">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-[12px] font-semibold">近 7 天审查量</div>
                <div className="mt-0.5 text-[9.5px] text-slate">柱高为审查量，数字为平均风险分</div>
              </div>
              <div className="font-mono text-[8px] uppercase tracking-wider text-slate">
                Last 7 days
              </div>
            </div>
            <div className="mt-5 grid h-[150px] grid-cols-7 items-end gap-2 border-b border-line pb-0">
              {data.trend.map((item) => (
                <div key={item.date} className="flex h-full flex-col items-center justify-end gap-2">
                  <span className="font-mono text-[8px] text-slate">
                    {item.avg_score ?? "—"}
                  </span>
                  <div
                    className={`w-full max-w-[42px] ${item.count > 0 ? "bg-ink" : "bg-line/50"}`}
                    style={{
                      height: `${Math.max(3, (item.count / maxTrend) * 82)}px`,
                    }}
                  />
                </div>
              ))}
            </div>
            <div className="mt-2 grid grid-cols-7 gap-2">
              {data.trend.map((item) => (
                <div key={item.date} className="text-center font-mono text-[8px] text-slate">
                  {item.date}
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          {/* Risk distribution */}
          <section className="panel p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[12px] font-semibold">风险分布</div>
                <div className="mt-0.5 text-[9.5px] text-slate">已完成审查的合同</div>
              </div>
              <span className="font-display text-[22px] font-semibold">{totalRisk}</span>
            </div>

            <div className="mt-4 flex h-2 w-full overflow-hidden">
              {(Object.keys(data.risk_distribution) as RiskLevel[]).map((level) => (
                <div
                  key={level}
                  className={riskColor[level]}
                  style={{
                    width: `${totalRisk ? (data.risk_distribution[level] / totalRisk) * 100 : 0}%`,
                  }}
                />
              ))}
            </div>

            <div className="mt-4 space-y-2">
              {(Object.keys(data.risk_distribution) as RiskLevel[]).map((level) => (
                <div key={level} className="flex items-center gap-2 text-[10px]">
                  <span className={`h-1.5 w-1.5 ${riskColor[level]}`} />
                  <span className="text-slate">{riskLabels[level]}</span>
                  <span className="ml-auto font-mono text-[10px] text-ink">
                    {data.risk_distribution[level]}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Categories */}
          <section className="panel p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <div className="text-[12px] font-semibold">高频风险</div>
              <span className="font-mono text-[8px] uppercase tracking-wider text-slate">
                {data.total_findings} findings
              </span>
            </div>
            <div className="mt-4 space-y-3">
              {data.category_distribution.slice(0, 6).map((item) => {
                const max = data.category_distribution[0]?.count || 1;
                return (
                  <div key={item.name}>
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-ink/75">{item.name}</span>
                      <span className="font-mono text-[9px] text-slate">
                        {item.count}
                        {item.critical > 0 && <span className="ml-1 text-seal">· {item.critical}</span>}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1 w-full bg-line/60">
                      <div
                        className="h-full bg-ochre"
                        style={{ width: `${Math.max(6, (item.count / max) * 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Version timeline */}
          <section className="panel p-4 sm:p-5">
            <div className="text-[12px] font-semibold">版本变化</div>
            <div className="mt-4 border-l border-line pl-4">
              <div className="relative pb-5">
                <span className="absolute -left-[21px] top-1 h-2 w-2 bg-seal" />
                <div className="font-mono text-[8px] uppercase tracking-wider text-seal">
                  V1 / 对方版本
                </div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-display text-[24px] font-semibold text-seal">35</span>
                  <span className="text-[9px] text-slate">20 项风险</span>
                </div>
              </div>
              <div className="relative">
                <span className="absolute -left-[21px] top-1 h-2 w-2 bg-moss" />
                <div className="font-mono text-[8px] uppercase tracking-wider text-moss">
                  V2 / 我方修订
                </div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-display text-[24px] font-semibold text-moss">96</span>
                  <span className="text-[9px] text-slate">19 项已解决</span>
                </div>
              </div>
            </div>
          </section>

          <section className="border-l-2 border-seal py-1 pl-4">
            <div className="rule-label text-seal">今日建议</div>
            <p className="mt-2 text-[10.5px] leading-5 text-ink/70">
              先处理恒泰 SaaS 合同的
              <strong className="font-medium text-ink">责任上限</strong>与
              <strong className="font-medium text-ink">单方解除</strong>，
              再约 30 分钟电话沟通。
            </p>
            <Link
              to="/app/contracts"
              className="mt-2 inline-flex items-center gap-1 text-[10px] font-medium text-seal hover:underline"
            >
              去处理
              <ArrowRight size={11} />
            </Link>
          </section>
        </aside>
      </div>

      <UploadDialog open={uploadOpen} onClose={() => setUploadOpen(false)} />
    </div>
  );
}
