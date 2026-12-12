import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { ChevronDown, Search } from "lucide-react";
import { api } from "../lib/api";
import type { Rule, Severity } from "../lib/types";
import { useI18n } from "../lib/i18n";

const severities: (Severity | "all")[] = ["all", "critical", "high", "medium", "low"];

const severityStyle: Record<Severity, string> = {
  critical: "border-seal text-seal",
  high: "border-amber text-amber",
  medium: "border-ochre text-ochre",
  low: "border-moss text-moss",
};

export function RulesPage() {
  const { lang, t } = useI18n();
  const allLabel = lang === "en" ? "All" : "全部";
  const [rules, setRules] = useState<Rule[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState(allLabel);
  const [severity, setSeverity] = useState<Severity | "all">("all");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setCategory(allLabel);
    api
      .rules(lang)
      .then(setRules)
      .finally(() => setLoading(false));
  }, [lang]);

  const categories = useMemo(() => {
    const set = new Set(rules.map((rule) => rule.category));
    return [allLabel, ...Array.from(set)];
  }, [rules]);

  const visible = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return rules.filter((rule) => {
      if (category !== allLabel && rule.category !== category) return false;
      if (severity !== "all" && rule.severity !== severity) return false;
      if (keyword) {
        const haystack = `${rule.title} ${rule.description} ${rule.tags.join(" ")}`.toLowerCase();
        if (!haystack.includes(keyword)) return false;
      }
      return true;
    });
  }, [rules, category, severity, query, allLabel]);

  const counts = useMemo(
    () => ({
      critical: rules.filter((rule) => rule.severity === "critical").length,
      high: rules.filter((rule) => rule.severity === "high").length,
      categories: new Set(rules.map((rule) => rule.category)).size,
    }),
    [rules],
  );

  return (
    <div className="space-y-7">
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <div className="rule-label">Rule library / v1.0</div>
          <h1 className="mt-2 font-display text-[32px] font-semibold tracking-[-0.03em] sm:text-[38px]">
            {lang === "en" ? "Risk rules" : "风险规则"}
          </h1>
          <p className="mt-1.5 text-[11.5px] text-slate">
            {lang === "en"
              ? "Rules make the review complete and explainable; the model makes it readable and negotiable."
              : "规则负责“查得全、说得清”，模型负责“看得懂、谈得动”。"}
          </p>
        </div>
        <div className="flex divide-x divide-line border-y border-line">
          {[
            [lang === "en" ? "Rules" : "规则", rules.length],
            [lang === "en" ? "Categories" : "类别", counts.categories],
            [lang === "en" ? "Critical" : "极高", counts.critical],
            [lang === "en" ? "High" : "高", counts.high],
          ].map(([label, value]) => (
            <div key={String(label)} className="px-4 py-2.5 first:pl-0 last:pr-0">
              <div className="font-mono text-[7.5px] uppercase tracking-wider text-slate">{label}</div>
              <div className="mt-0.5 font-display text-[20px] font-semibold">{value}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-3 border-y border-line py-3">
        <div className="flex flex-wrap gap-1.5">
          {categories.map((item) => (
            <button
              key={item}
              onClick={() => setCategory(item)}
              className={clsx(
                "border px-2 py-1 font-mono text-[8px] uppercase tracking-wider transition",
                category === item
                  ? "border-ink bg-ink text-paper"
                  : "border-line text-slate hover:border-ink/40 hover:text-ink",
              )}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="font-mono text-[8px] uppercase tracking-wider text-slate">
            {visible.length} {lang === "en" ? "rules" : "条规则"}
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1">
              {severities.map((item) => (
                <button
                  key={item}
                  onClick={() => setSeverity(item)}
                  className={clsx(
                    "px-1.5 py-1 font-mono text-[8px] uppercase tracking-wider transition",
                    severity === item ? "bg-ink text-paper" : "text-slate hover:text-ink",
                  )}
                >
                  {item === "all" ? allLabel : t(`risk.${item}`)}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search
                size={11}
                className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-slate/60"
              />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={lang === "en" ? "Search rules" : "搜索规则"}
                className="w-36 border border-line bg-paper-3 py-1.5 pl-6 pr-2 text-[9.5px] outline-none focus:border-ink"
              />
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[0, 1, 2, 3, 4].map((item) => (
            <div key={item} className="h-16 animate-pulse border border-line bg-ink/[0.025]" />
          ))}
        </div>
      ) : (
        <div className="border border-line">
          <div className="hidden grid-cols-[56px_1fr_110px_90px_24px] border-b border-line bg-paper-2/50 px-4 py-2.5 font-mono text-[7.5px] uppercase tracking-[0.14em] text-slate md:grid">
            <span>ID</span>
            <span>{lang === "en" ? "Rule" : "规则"}</span>
            <span>{lang === "en" ? "Category" : "类别"}</span>
            <span>{lang === "en" ? "Severity" : "等级"}</span>
            <span />
          </div>
          <div className="divide-y divide-line/70">
            {visible.map((rule) => {
              const open = expanded === rule.id;
              return (
                <div key={rule.id}>
                  <button
                    onClick={() => setExpanded(open ? null : rule.id)}
                    className="group grid w-full grid-cols-[1fr_24px] items-start gap-3 px-4 py-4 text-left transition hover:bg-paper/60 md:grid-cols-[56px_1fr_110px_90px_24px]"
                  >
                    <span className="hidden pt-0.5 font-mono text-[8px] text-slate/60 md:block">
                      {rule.id}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[11.5px] font-medium leading-5">{rule.title}</span>
                      <span
                        className={clsx(
                          "mt-1 block text-[9.5px] leading-5 text-slate",
                          !open && "line-clamp-1",
                        )}
                      >
                        {rule.description}
                      </span>
                    </span>
                    <span className="hidden pt-0.5 text-[9.5px] text-slate md:block">{rule.category}</span>
                    <span className="hidden pt-0.5 md:block">
                      <span
                        className={clsx(
                          "inline-flex border px-1.5 py-0.5 font-mono text-[7.5px] uppercase tracking-wider",
                          severityStyle[rule.severity],
                        )}
                      >
                        {t(`risk.${rule.severity}`)}
                      </span>
                    </span>
                    <ChevronDown
                      size={12}
                      className={clsx("mt-1 text-slate/40 transition", open && "rotate-180 text-seal")}
                    />
                  </button>

                  {open && (
                    <div className="grid gap-5 border-t border-line/60 bg-paper/50 px-4 py-4 md:grid-cols-3 md:pl-[72px]">
                      <div>
                        <div className="rule-label text-moss">{t("detail.suggestion")}</div>
                        <p className="mt-1.5 text-[9.5px] leading-5 text-ink/65">{rule.suggestion}</p>
                      </div>
                      <div>
                        <div className="rule-label">{t("detail.negotiation")}</div>
                        <p className="mt-1.5 text-[9.5px] leading-5 text-ink/65">{rule.negotiation}</p>
                      </div>
                      <div>
                        <div className="rule-label text-seal">{t("detail.fallback")}</div>
                        <p className="mt-1.5 text-[9.5px] leading-5 text-ink/65">{rule.fallback}</p>
                        <div className="mt-2 font-mono text-[7.5px] text-slate">
                          {rule.legal_basis || "—"}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-y border-line py-3">
        <div className="text-[10px] text-slate">
          {lang === "en"
            ? "Want rules that fit your business? Adjust risk appetite and disabled clauses in the playbook."
            : "想让规则更贴合业务？在审查策略中调整风险偏好与禁用条款。"}
        </div>
        <a href="/app/playbook" className="btn-ghost !py-1.5 text-[10px]">
          {lang === "en" ? "Configure playbook" : "配置审查策略"}
        </a>
      </div>
    </div>
  );
}
