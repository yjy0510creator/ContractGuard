import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import clsx from "clsx";
import { ArrowRight, Search } from "lucide-react";
import { api } from "../lib/api";
import { useI18n } from "../lib/i18n";
import type { SimilarClause } from "../lib/types";

const suggestions = ["无限责任", "付款账期", "数据出境", "自动续约", "知识产权"];

const riskFilters = [
  { key: "", label: "全部" },
  { key: "critical", label: "极高" },
  { key: "high", label: "高" },
  { key: "medium", label: "中" },
  { key: "low", label: "低" },
];

const riskText: Record<string, string> = {
  critical: "text-seal",
  high: "text-amber",
  medium: "text-ochre",
  low: "text-moss",
};

export function PrecedentsPage() {
  const { lang } = useI18n();
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [risk, setRisk] = useState("");
  const [items, setItems] = useState<SimilarClause[]>([]);
  const [stats, setStats] = useState({ clauses: 0, contracts: 0, high_risk_clauses: 0 });
  const [loading, setLoading] = useState(true);

  const load = (q: string, level: string) => {
    setLoading(true);
    api
      .precedents(q, level, 20)
      .then((result) => {
        setItems(result.items);
        setStats(result.stats);
        setSubmitted(result.query);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load("", "");
  }, []);

  const submit = (event?: React.FormEvent) => {
    event?.preventDefault();
    load(query.trim(), risk);
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <div className="rule-label">Precedent library / clause assets</div>
          <h1 className="mt-2 font-display text-[32px] font-semibold tracking-[-0.03em] sm:text-[38px]">
            {lang === "en" ? "Precedent library" : "先例库"}
          </h1>
          <p className="mt-1.5 text-[11.5px] text-slate">
            {lang === "en"
              ? "Search similar clauses across past contracts and see how they were reviewed."
              : "搜索公司历史合同里的相似条款，看看以前怎么审、风险最后怎么处理。"}
          </p>
        </div>
        <div className="flex divide-x divide-line border-y border-line">
          {[
            [lang === "en" ? "Clauses" : "条款", stats.clauses],
            [lang === "en" ? "Contracts" : "合同", stats.contracts],
            [lang === "en" ? "High-risk clauses" : "高风险条款", stats.high_risk_clauses],
          ].map(([label, value]) => (
            <div key={String(label)} className="px-4 py-2.5 first:pl-0 last:pr-0">
              <div className="font-mono text-[7.5px] uppercase tracking-wider text-slate">{label}</div>
              <div className="mt-0.5 font-display text-[22px] font-semibold">{value}</div>
            </div>
          ))}
        </div>
      </div>

      <form onSubmit={submit} className="border-y border-line py-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate/50"
            />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={
                lang === "en"
                  ? "Search clauses, e.g. unlimited liability, payment terms, data export"
                  : "输入条款关键词，例如：无限责任、付款账期、数据出境"
              }
              className="w-full border border-line bg-paper-3 py-3 pl-9 pr-3 font-display text-[13px] outline-none transition placeholder:font-sans placeholder:text-[10.5px] placeholder:text-slate/55 focus:border-ink"
            />
          </div>
          <button type="submit" className="btn-seal !px-5">
            {lang === "en" ? "Search precedents" : "检索先例"}
            <ArrowRight size={13} />
          </button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="font-mono text-[7.5px] uppercase tracking-wider text-slate">
            {lang === "en" ? "Try" : "试试"}
          </span>
          {suggestions.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setQuery(item);
                load(item, risk);
              }}
              className="border border-line px-2 py-1 text-[9px] text-slate transition hover:border-seal/40 hover:text-seal"
            >
              {item}
            </button>
          ))}
          <span className="mx-1 h-3 w-px bg-line" />
          {riskFilters.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setRisk(item.key);
                load(query.trim(), item.key);
              }}
              className={clsx(
                "px-2 py-1 font-mono text-[8px] uppercase tracking-wider transition",
                risk === item.key
                  ? "bg-ink text-paper"
                  : "text-slate hover:text-ink",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </form>

      <div className="flex items-center justify-between border-b border-line pb-2">
        <div className="font-mono text-[8px] uppercase tracking-wider text-slate">
          {submitted
            ? lang === "en"
              ? `Results for “${submitted}”`
              : `“${submitted}” 的结果`
            : lang === "en"
              ? "Recently indexed clauses"
              : "最近入库条款"}
        </div>
        <div className="font-mono text-[8px] text-slate">{items.length} results</div>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[0, 1, 2, 3, 4].map((item) => (
            <div key={item} className="h-16 animate-pulse border border-line bg-ink/[0.02]" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="border border-line py-16 text-center">
          <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-slate">No precedents</div>
          <h2 className="mt-3 font-display text-[18px] font-semibold">
            {lang === "en" ? "No similar clauses found" : "没有找到相似条款"}
          </h2>
          <p className="mt-1 text-[10.5px] text-slate">
            {lang === "en"
              ? "Try another keyword, or review a new contract to build the clause library."
              : "换个关键词，或先审查一份新合同来建立条款资产。"}
          </p>
        </div>
      ) : (
        <div className="border border-line">
          <div className="hidden grid-cols-[90px_1fr_110px_80px_24px] border-b border-line bg-paper-2/50 px-4 py-2.5 font-mono text-[7.5px] uppercase tracking-[0.14em] text-slate md:grid">
            <span>{submitted ? (lang === "en" ? "Match" : "匹配") : lang === "en" ? "Source" : "来源"}</span>
            <span>{lang === "en" ? "Clause / contract" : "条款 / 合同"}</span>
            <span>{lang === "en" ? "Contract risk" : "合同风险"}</span>
            <span>{lang === "en" ? "Clause" : "条款号"}</span>
            <span />
          </div>
          <div className="divide-y divide-line/70">
            {items.map((item) => (
              <Link
                key={`${item.contract_id}-${item.clause_id}`}
                to={`/app/contracts/${item.contract_id}`}
                className="group grid grid-cols-[1fr_24px] items-start gap-3 px-4 py-4 transition hover:bg-paper/60 md:grid-cols-[90px_1fr_110px_80px_24px]"
              >
                <div className="hidden md:block">
                  {submitted ? (
                    <div>
                      <div className="font-display text-[20px] font-semibold text-seal">
                        {Math.round(item.similarity * 100)}
                        <span className="ml-0.5 font-sans text-[9px] font-normal text-slate">%</span>
                      </div>
                      <div className="font-mono text-[7px] uppercase tracking-wider text-slate">
                        similarity
                      </div>
                    </div>
                  ) : (
                    <div className="font-mono text-[8px] uppercase tracking-wider text-slate">
                      indexed
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11.5px] font-medium">
                      第 {item.clause_index} 条 ·{" "}
                      {item.heading.replace(/^第[一二三四五六七八九十百零〇\d]+条\s*/, "")}
                    </span>
                    <span
                      className={clsx(
                        "border px-1 py-0.5 font-mono text-[7px] uppercase tracking-wider",
                        riskText[item.risk_level],
                        item.risk_level === "critical"
                          ? "border-seal"
                          : item.risk_level === "high"
                            ? "border-amber"
                            : item.risk_level === "medium"
                              ? "border-ochre"
                              : "border-moss",
                      )}
                    >
                      {item.risk_level === "critical"
                        ? "极高"
                        : item.risk_level === "high"
                          ? "高"
                          : item.risk_level === "medium"
                            ? "中"
                            : "低"}
                    </span>
                  </div>
                  <div className="mt-1 line-clamp-2 font-display text-[10px] leading-5 text-ink/60">
                    {item.text}
                  </div>
                  <div className="mt-1 truncate font-mono text-[8px] uppercase tracking-wider text-slate">
                    {item.contract_title}
                  </div>
                </div>
                <div className="hidden items-center gap-2 md:flex">
                  <span className={clsx("font-display text-[17px] font-semibold", riskText[item.risk_level])}>
                    {item.risk_score}
                  </span>
                  <span className="font-mono text-[7px] text-slate">/100</span>
                </div>
                <div className="hidden md:block">
                  <span className="font-mono text-[8px] text-slate">CG-{String(item.contract_id).padStart(5, "0")}</span>
                </div>
                <ArrowRight
                  size={12}
                  className="mt-1 text-slate/25 transition group-hover:text-ink"
                />
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="border-l-2 border-seal pl-3 font-mono text-[8px] uppercase leading-5 tracking-wider text-slate">
        {lang === "en"
          ? "Cross-contract search is limited to the current user; similarity is not a legal conclusion."
          : "跨合同检索只覆盖同一用户；相似度来自条款向量，不代表法律结论。"}
      </div>
    </div>
  );
}
