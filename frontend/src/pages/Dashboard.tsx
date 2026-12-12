import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Clock3,
  FilePlus2,
  Files,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "../lib/api";
import type { DashboardSummary, RiskLevel } from "../lib/types";
import { useSession } from "../lib/session";
import { RiskBadge, StatusBadge } from "../components/Badges";
import { StatCard } from "../components/StatCard";
import { UploadDialog } from "../components/UploadDialog";
import { formatDate, riskLabels } from "../lib/format";

const riskColors: Record<RiskLevel, string> = {
  critical: "#B6472F",
  high: "#C77D24",
  medium: "#C6A15B",
  low: "#2F7D5D",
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

  const load = () => {
    setError("");
    api
      .dashboard()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : "加载失败"));
  };

  useEffect(() => {
    load();
  }, []);

  if (!data) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-64 animate-pulse rounded-lg bg-ink/[0.06]" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="h-28 animate-pulse rounded-2xl bg-ink/[0.05]" />
          ))}
        </div>
        <div className="h-80 animate-pulse rounded-2xl bg-ink/[0.05]" />
        {error && <div className="text-[12px] text-rust">{error}</div>}
      </div>
    );
  }

  const pieData = (Object.keys(data.risk_distribution) as RiskLevel[])
    .map((key) => ({
      key,
      name: riskLabels[key],
      value: data.risk_distribution[key],
    }))
    .filter((item) => item.value > 0);

  const today = new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  }).format(new Date());

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="eyebrow">Overview · 演示数据</div>
          <h1 className="mt-2 font-display text-[28px] font-semibold tracking-tight sm:text-[32px]">
            {greeting()}，{user.name.slice(0, 1)}总
          </h1>
          <p className="mt-1.5 text-[12px] text-slate">
            {today} · 你的合同审查工作台已就绪。
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/app/contracts" className="btn-ghost">
            查看全部合同
          </Link>
          <button onClick={() => setUploadOpen(true)} className="btn-primary">
            <FilePlus2 size={15} />
            审查新合同
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="合同总数"
          value={data.total_contracts}
          suffix="份"
          hint={`已完成 ${data.completed_contracts} 份`}
          icon={Files}
        />
        <StatCard
          label="平均风险分"
          value={data.avg_risk_score}
          suffix="/ 100"
          hint="分数越低，风险越高"
          icon={ShieldAlert}
          tone="gold"
        />
        <StatCard
          label="高风险合同"
          value={data.high_risk_count}
          suffix="份"
          hint={`${data.critical_findings} 项极高风险待处理`}
          icon={AlertTriangle}
          tone="rust"
        />
        <StatCard
          label="预计节省法务工时"
          value={data.estimated_hours_saved}
          suffix="小时"
          hint={`平均审查 ${data.avg_analysis_seconds < 1 ? "<1" : data.avg_analysis_seconds}s / 份`}
          icon={Clock3}
          tone="moss"
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.55fr_0.95fr]">
        <div className="space-y-5">
          <div className="card p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-semibold">审查趋势</h2>
                <p className="mt-1 text-[11px] text-slate">
                  近 7 天审查量与平均风险分（分数越高越安全）
                </p>
              </div>
              <div className="flex items-center gap-4 text-[10px] text-slate">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-sm bg-ink/80" />
                  审查量
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-gold" />
                  平均分
                </span>
              </div>
            </div>

            <div className="mt-5 h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={data.trend} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="rgba(14,27,42,0.06)" vertical={false} />
                  <XAxis
                    dataKey="date"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#68727E", fontSize: 10 }}
                    dy={8}
                  />
                  <YAxis
                    yAxisId="left"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#68727E", fontSize: 10 }}
                    allowDecimals={false}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    domain={[0, 100]}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#68727E", fontSize: 10 }}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(14,27,42,0.03)" }}
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid rgba(14,27,42,0.1)",
                      background: "#fffdf8",
                      fontSize: 11,
                      boxShadow: "0 12px 30px rgba(14,27,42,0.1)",
                    }}
                  />
                  <Bar
                    yAxisId="left"
                    dataKey="count"
                    name="审查量"
                    fill="#0E1B2A"
                    barSize={22}
                    radius={[5, 5, 0, 0]}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="avg_score"
                    name="平均风险分"
                    stroke="#C6A15B"
                    strokeWidth={2.2}
                    dot={{ r: 3.5, fill: "#C6A15B", strokeWidth: 0 }}
                    connectNulls
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 sm:px-6">
              <div>
                <h2 className="text-[15px] font-semibold">最近审查</h2>
                <p className="mt-1 text-[11px] text-slate">按创建时间排序</p>
              </div>
              <Link
                to="/app/contracts"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8A6A2F] hover:underline"
              >
                全部
                <ArrowRight size={12} />
              </Link>
            </div>
            <div className="divide-y divide-ink/[0.06] border-t border-ink/[0.06]">
              {data.recent_contracts.map((contract) => (
                <button
                  key={contract.id}
                  onClick={() => navigate(`/app/contracts/${contract.id}`)}
                  className="group flex w-full items-center gap-3 px-5 py-3.5 text-left transition hover:bg-gold/[0.035] sm:px-6"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ink/[0.04] text-ink/50">
                    <Files size={15} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[12.5px] font-medium">{contract.title}</span>
                      <span className="hidden shrink-0 rounded-full bg-ink/[0.05] px-1.5 py-0.5 text-[9px] text-slate sm:inline">
                        {contract.version_label}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-[10px] text-slate">
                      <span className="truncate">{contract.counterparty || "未填写相对方"}</span>
                      <span className="h-2.5 w-px bg-ink/10" />
                      <span>{formatDate(contract.created_at)}</span>
                      <span className="h-2.5 w-px bg-ink/10" />
                      <StatusBadge status={contract.status} />
                    </div>
                  </div>
                  <div className="hidden w-24 sm:block">
                    <div className="h-1.5 overflow-hidden rounded-full bg-ink/[0.07]">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${contract.risk_score}%`,
                          background: riskColors[contract.risk_level],
                        }}
                      />
                    </div>
                  </div>
                  <RiskBadge
                    level={contract.risk_level}
                    score={contract.risk_score}
                    className="shrink-0 scale-90"
                  />
                  <ArrowUpRight
                    size={14}
                    className="shrink-0 text-ink/20 transition group-hover:text-ink/60"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-5">
          <div className="card p-5 sm:p-6">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-[15px] font-semibold">风险分布</h2>
                <p className="mt-1 text-[11px] text-slate">已完成审查的合同</p>
              </div>
              <span className="text-[10px] text-slate">{data.completed_contracts} 份</span>
            </div>
            <div className="relative mt-2 h-[170px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={76}
                    paddingAngle={3}
                    stroke="none"
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.key} fill={riskColors[entry.key]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: 10,
                      border: "1px solid rgba(14,27,42,0.1)",
                      background: "#fffdf8",
                      fontSize: 11,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <div className="font-display text-[30px] font-semibold leading-none">
                  {data.completed_contracts}
                </div>
                <div className="mt-1 text-[9px] text-slate">合同</div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {pieData.map((entry) => (
                <div key={entry.key} className="flex items-center gap-2 rounded-lg bg-ink/[0.025] px-2.5 py-2">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ background: riskColors[entry.key] }}
                  />
                  <span className="text-[10.5px] text-slate">{entry.name}</span>
                  <span className="ml-auto text-[11px] font-semibold tabular-nums">
                    {entry.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold">高频风险类型</h2>
              <span className="text-[10px] text-slate">全部风险项</span>
            </div>
            <div className="mt-4 space-y-3">
              {data.category_distribution.slice(0, 6).map((item) => {
                const max = data.category_distribution[0]?.count || 1;
                return (
                  <div key={item.name}>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-ink/75">{item.name}</span>
                      <span className="tabular-nums text-slate">
                        {item.count}
                        {item.critical > 0 && (
                          <span className="ml-1 text-rust">· {item.critical} 极高</span>
                        )}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink/[0.06]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-gold/70 to-gold"
                        style={{ width: `${Math.max(8, (item.count / max) * 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl bg-ink p-5 text-paper">
            <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-gold/10 blur-2xl" />
            <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
              <Sparkles size={12} />
              今日建议
            </div>
            <p className="mt-3 text-[12px] leading-6 text-paper/70">
              恒泰 SaaS 合同的<strong className="font-medium text-paper">责任上限</strong>与
              <strong className="font-medium text-paper">单方解除</strong>仍未解决。
              建议先发修订版，再约 30 分钟电话沟通。
            </p>
            <Link
              to="/app/contracts"
              className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-medium text-gold hover:underline"
            >
              去处理
              <ArrowRight size={12} />
            </Link>
          </div>
        </div>
      </div>

      <UploadDialog open={uploadOpen} onClose={() => setUploadOpen(false)} />
    </div>
  );
}
