import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import {
  ChevronDown,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { api } from "../lib/api";
import type { Rule, Severity } from "../lib/types";
import { SeverityBadge } from "../components/Badges";
import { severityLabels } from "../lib/format";

const severities: (Severity | "all")[] = ["all", "critical", "high", "medium", "low"];

export function RulesPage() {
  const [rules, setRules] = useState<Rule[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("全部");
  const [severity, setSeverity] = useState<Severity | "all">("all");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    api
      .rules()
      .then(setRules)
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => {
    const set = new Set(rules.map((rule) => rule.category));
    return ["全部", ...Array.from(set)];
  }, [rules]);

  const visible = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return rules.filter((rule) => {
      if (category !== "全部" && rule.category !== category) return false;
      if (severity !== "all" && rule.severity !== severity) return false;
      if (keyword) {
        const haystack = `${rule.title} ${rule.description} ${rule.tags.join(" ")}`.toLowerCase();
        if (!haystack.includes(keyword)) return false;
      }
      return true;
    });
  }, [rules, category, severity, query]);

  const counts = useMemo(
    () => ({
      critical: rules.filter((rule) => rule.severity === "critical").length,
      high: rules.filter((rule) => rule.severity === "high").length,
      categories: new Set(rules.map((rule) => rule.category)).size,
    }),
    [rules],
  );

  return (
    <div className="space-y-6">
      <div>
        <div className="eyebrow">Rule Library</div>
        <h1 className="mt-2 font-display text-[28px] font-semibold tracking-tight sm:text-[32px]">
          风险规则库
        </h1>
        <p className="mt-1.5 text-[12px] text-slate">
          规则引擎负责“查得全、说得清”，大模型负责“看得懂、谈得动”。
        </p>
      </div>

      <div className="relative overflow-hidden rounded-2xl bg-ink px-5 py-6 text-paper sm:px-7">
        <div className="absolute -right-10 -top-16 h-48 w-48 rounded-full bg-gold/10 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-gold/25 bg-gold/[0.08] px-2.5 py-1 text-[9.5px] font-medium text-gold">
              <Sparkles size={10} />
              可解释 · 可配置 · 可扩展
            </div>
            <div className="mt-3 font-display text-[26px] font-semibold">
              {rules.length || 22} 条规则，覆盖 {counts.categories || 9} 类高频风险
            </div>
            <p className="mt-1.5 max-w-xl text-[11px] leading-5 text-paper/50">
              每条规则都包含触发模式、风险说明、修订文本、谈判话术与让步底线；
              可在「审查策略」中按企业风险偏好启用或停用。
            </p>
          </div>
          <div className="flex gap-5">
            <div>
              <div className="font-display text-[26px] font-semibold text-rust">{counts.critical}</div>
              <div className="text-[9px] text-paper/40">极高风险规则</div>
            </div>
            <div>
              <div className="font-display text-[26px] font-semibold text-amber">{counts.high}</div>
              <div className="text-[9px] text-paper/40">高风险规则</div>
            </div>
            <div>
              <div className="font-display text-[26px] font-semibold text-gold">{rules.length}</div>
              <div className="text-[9px] text-paper/40">规则总数</div>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap gap-1">
          {categories.map((item) => (
            <button
              key={item}
              onClick={() => setCategory(item)}
              className={clsx(
                "shrink-0 rounded-full border px-3 py-1.5 text-[10.5px] font-medium transition",
                category === item
                  ? "border-ink bg-ink text-paper"
                  : "border-ink/10 bg-white/50 text-slate hover:border-ink/25 hover:text-ink",
              )}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[10px] text-slate">
            共 <span className="font-semibold text-ink">{visible.length}</span> 条规则
            {category !== "全部" && ` · ${category}`}
          </div>
          <div className="flex shrink-0 items-center gap-2">
          <div className="flex shrink-0 items-center gap-1 rounded-xl border border-ink/10 bg-white/50 p-1">
            {severities.map((item) => (
              <button
                key={item}
                onClick={() => setSeverity(item)}
                className={clsx(
                  "whitespace-nowrap rounded-lg px-2 py-1 text-[10px] font-medium transition",
                  severity === item ? "bg-ink text-paper" : "text-slate hover:text-ink",
                )}
              >
                {item === "all" ? "全部" : severityLabels[item]}
              </button>
            ))}
          </div>
          <div className="relative shrink-0">
            <Search
              size={13}
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate/60"
            />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索规则"
              className="w-40 rounded-xl border border-ink/10 bg-white/50 py-2 pl-7 pr-2 text-[10.5px] outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/15"
            />
          </div>
        </div>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="h-40 animate-pulse rounded-2xl bg-ink/[0.05]" />
          ))}
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((rule) => {
            const open = expanded === rule.id;
            return (
              <button
                key={rule.id}
                onClick={() => setExpanded(open ? null : rule.id)}
                className={clsx(
                  "card group flex flex-col p-5 text-left transition hover:-translate-y-0.5 hover:shadow-lift",
                  open && "border-gold/50 bg-gold/[0.035]",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <SeverityBadge severity={rule.severity} />
                    <span className="rounded bg-ink/[0.04] px-1.5 py-0.5 text-[9px] text-slate">
                      {rule.category}
                    </span>
                  </div>
                  <span className="text-[9px] font-medium text-slate/60">{rule.id}</span>
                </div>
                <h3 className="mt-3 text-[13px] font-semibold leading-5">{rule.title}</h3>
                <p className={clsx("mt-1.5 text-[11px] leading-5 text-slate", !open && "line-clamp-3")}>
                  {rule.description}
                </p>

                {open && (
                  <div className="mt-4 space-y-3 border-t border-ink/[0.07] pt-3">
                    <div>
                      <div className="flex items-center gap-1 text-[9px] font-semibold uppercase tracking-wider text-moss">
                        <ShieldCheck size={10} />
                        建议修订
                      </div>
                      <p className="mt-1 text-[10.5px] leading-5 text-ink/70">{rule.suggestion}</p>
                    </div>
                    <div>
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-[#8A6A2F]">
                        谈判话术
                      </div>
                      <p className="mt-1 text-[10.5px] leading-5 text-ink/70">{rule.negotiation}</p>
                    </div>
                    <div>
                      <div className="text-[9px] font-semibold uppercase tracking-wider text-rust/80">
                        让步底线
                      </div>
                      <p className="mt-1 text-[10.5px] leading-5 text-ink/70">{rule.fallback}</p>
                    </div>
                    <div className="text-[9px] text-slate">{rule.legal_basis}</div>
                  </div>
                )}

                <div className="mt-3 flex items-center justify-between border-t border-ink/[0.05] pt-3">
                  <div className="flex flex-wrap gap-1">
                    {rule.tags.slice(0, 2).map((tag) => (
                      <span key={tag} className="rounded-full bg-ink/[0.04] px-2 py-0.5 text-[8.5px] text-slate">
                        #{tag}
                      </span>
                    ))}
                  </div>
                  <ChevronDown
                    size={13}
                    className={clsx("text-slate/50 transition", open && "rotate-180 text-[#8A6A2F]")}
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-white/50 px-4 py-3">
        <div className="flex items-center gap-2 text-[11px] text-slate">
          <SlidersHorizontal size={13} className="text-[#8A6A2F]" />
          想让规则更贴合你的业务？在审查策略中调整风险偏好与禁用条款。
        </div>
        <a href="/app/playbook" className="btn-ghost !py-1.5 text-[10.5px]">
          配置审查策略
        </a>
      </div>
    </div>
  );
}
