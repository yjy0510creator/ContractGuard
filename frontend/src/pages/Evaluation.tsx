import { useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { Check, Loader2, RefreshCw, Upload, X } from "lucide-react";
import { api } from "../lib/api";
import { useI18n } from "../lib/i18n";
import type { EvaluationReport } from "../lib/types";
import { formatDateTime } from "../lib/format";

export function EvaluationPage() {
  const { lang } = useI18n();
  const [report, setReport] = useState<EvaluationReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [onlyFailed, setOnlyFailed] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [importing, setImporting] = useState(false);
  const [toast, setToast] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const importLabels = async (file: File) => {
    setImporting(true);
    setToast("");
    try {
      const next = await api.importEvaluation(file);
      setReport(next);
      setToast(lang === "en" ? "Labels imported" : "标注集已导入");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Import failed");
    } finally {
      setImporting(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const clearLabels = async () => {
    const next = await api.clearEvaluation();
    setReport(next);
    setToast(lang === "en" ? "Back to the built-in regression set" : "已恢复内置回归集");
  };

  const load = (run = false) => {
    if (run) setRunning(true);
    else setLoading(true);
    api
      .evaluation()
      .then(setReport)
      .finally(() => {
        setLoading(false);
        setRunning(false);
      });
  };

  useEffect(() => {
    load();
  }, []);

  const run = () => {
    setToast("");
    load(true);
    window.setTimeout(() => setToast("评估已重新运行"), 600);
  };

  const cases = useMemo(() => {
    if (!report) return [];
    const list = onlyFailed ? report.details.filter((item) => !item.ok) : report.details;
    return showAll ? list : list.slice(0, 10);
  }, [report, onlyFailed, showAll]);

  if (loading || !report) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-48 animate-pulse bg-ink/[0.06]" />
        <div className="h-24 animate-pulse border border-line bg-ink/[0.025]" />
        <div className="h-72 animate-pulse border border-line bg-ink/[0.025]" />
      </div>
    );
  }

  const ruleRows = Object.entries(report.per_rule).sort(
    (a, b) => b[1].fn + b[1].fp - (a[1].fn + a[1].fp),
  );

  return (
    <div className="space-y-7">
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <div className="rule-label">Evaluation / {report.dataset}</div>
          <h1 className="mt-2 font-display text-[32px] font-semibold tracking-[-0.03em] sm:text-[38px]">
            {lang === "en" ? "Evaluation" : "评估看板"}
          </h1>
          <p className="mt-1.5 text-[11.5px] text-slate">
            {lang === "en"
              ? "Rule regression metrics, failure cases and error boundaries — a reproducible labeled-set evaluation, not model self-scoring."
              : "规则回归指标、失败样本与误差边界。不是“模型自评”，是可复现的标注集评估。"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept=".json,.csv"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void importLabels(file);
            }}
          />
          <button
            onClick={() => fileRef.current?.click()}
            disabled={importing}
            className="btn-ghost"
          >
            {importing ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
            {lang === "en" ? "Import labels" : "导入标注"}
          </button>
          {report.dataset === "local-labels" && (
            <button onClick={clearLabels} className="font-mono text-[8px] uppercase tracking-wider text-slate hover:text-seal">
              {lang === "en" ? "Reset" : "恢复内置"}
            </button>
          )}
          <button onClick={run} disabled={running} className="btn-ghost">
            {running ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
            {lang === "en" ? "Run evaluation" : "运行评估"}
          </button>
        </div>
      </div>

      <div className="border-l-2 border-seal bg-seal/[0.035] px-4 py-3">
        <div className="font-mono text-[8px] uppercase tracking-wider text-seal">
          Dataset disclaimer
        </div>
        <p className="mt-1 text-[10.5px] leading-5 text-ink/70">
          {lang === "en" ? (
            <>
              This is a <strong className="font-medium">{report.cases}-case synthetic regression set</strong>{" "}
              ({report.positive_cases} positive / {report.negative_cases} negative) for regression and error
              analysis. It <strong className="font-medium">does not represent real-contract accuracy</strong>.
              Real labels only require replacing <code className="font-mono text-[8px]">backend/evaluation/gold.json</code>;
              the API and dashboard stay unchanged.
            </>
          ) : (
            <>
              当前是 <strong className="font-medium">{report.cases} 条合成条款的回归集</strong>
              （{report.positive_cases} 正 / {report.negative_cases} 负），用于回归与误差分析，
              <strong className="font-medium">不代表真实合同上的准确率</strong>。真实回标需替换
              `backend/evaluation/gold.json`，接口和看板无需改动。
            </>
          )}
        </p>
      </div>

      <section className="grid grid-cols-2 border-y border-line lg:grid-cols-5">
        {[
          [
            "Precision",
            `${(report.precision * 100).toFixed(1)}%`,
            `95% CI ${(report.confidence_intervals.precision[0] * 100).toFixed(1)}–100`,
          ],
          [
            "Recall",
            `${(report.recall * 100).toFixed(1)}%`,
            `95% CI ${(report.confidence_intervals.recall[0] * 100).toFixed(1)}–100`,
          ],
          [
            "F1",
            `${(report.f1 * 100).toFixed(1)}%`,
            `95% CI ${(report.confidence_intervals.f1[0] * 100).toFixed(1)}–100`,
          ],
          ["Grounding", `${(report.grounding_coverage * 100).toFixed(1)}%`, "证据可溯源"],
          ["Samples", report.cases, `${report.rules_evaluated} 条规则`],
        ].map(([label, value, note], index) => (
          <div
            key={label}
            className={clsx(
              "px-0 py-4 lg:px-5 lg:py-5",
              index > 0 && "lg:border-l lg:border-line",
              index % 2 === 1 && "border-l border-line pl-4 lg:pl-5",
            )}
          >
            <div className="rule-label">{label}</div>
            <div className="mt-1.5 font-display text-[28px] font-semibold leading-none">
              {value}
            </div>
            <div className="mt-1.5 font-mono text-[7.5px] uppercase tracking-wider text-slate">
              {note}
            </div>
          </div>
        ))}
      </section>

      <div className="flex flex-wrap items-center gap-4 border-y border-line py-2.5 font-mono text-[8px] uppercase tracking-wider text-slate">
        <span className="text-ink">Failure attribution</span>
        <span>FN {report.failure_attribution.false_negative}</span>
        <span>FP {report.failure_attribution.false_positive}</span>
        <span>MIXED {report.failure_attribution.mixed}</span>
        <span className={report.dataset_validation.valid ? "text-moss" : "text-seal"}>
          Dataset {report.dataset_validation.valid ? "valid" : "invalid"}
        </span>
        {report.dataset_validation.warnings.length > 0 && (
          <span className="text-ochre">{report.dataset_validation.warnings.length} warnings</span>
        )}
      </div>

      <div className="grid gap-7 xl:grid-cols-[1fr_320px]">
        <div className="space-y-7">
          <section>
            <div className="flex items-center gap-3">
              <span className="rule-label">01 / Per-rule</span>
              <span className="h-px flex-1 bg-line" />
            </div>
            <div className="mt-3 border border-line">
              <div className="hidden grid-cols-[60px_1fr_50px_50px_50px_70px] border-b border-line bg-paper-2/50 px-3 py-2.5 font-mono text-[7px] uppercase tracking-wider text-slate md:grid">
                <span>Rule</span>
                <span>Name</span>
                <span className="text-right">TP</span>
                <span className="text-right">FP</span>
                <span className="text-right">FN</span>
                <span className="text-right">Precision</span>
              </div>
              <div className="max-h-[420px] divide-y divide-line/60 overflow-y-auto">
                {ruleRows.map(([ruleId, item]) => {
                  const precision = item.tp / Math.max(1, item.tp + item.fp);
                  return (
                    <div
                      key={ruleId}
                      className="grid grid-cols-[1fr_60px] items-center gap-2 px-3 py-2.5 md:grid-cols-[60px_1fr_50px_50px_50px_70px]"
                    >
                      <span className="font-mono text-[8px] text-seal">{ruleId}</span>
                      <span className="min-w-0 truncate text-[9.5px] text-ink/75">{item.title}</span>
                      <span className="hidden text-right font-mono text-[9px] text-moss md:block">
                        {item.tp}
                      </span>
                      <span className="hidden text-right font-mono text-[9px] text-amber md:block">
                        {item.fp}
                      </span>
                      <span className="hidden text-right font-mono text-[9px] text-seal md:block">
                        {item.fn}
                      </span>
                      <span className="text-right font-mono text-[8px] text-slate">
                        {(precision * 100).toFixed(0)}%
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          <section>
            <div className="flex flex-wrap items-center gap-3">
              <span className="rule-label">02 / Cases</span>
              <span className="h-px flex-1 bg-line" />
              <button
                onClick={() => setOnlyFailed((value) => !value)}
                className={clsx(
                  "font-mono text-[8px] uppercase tracking-wider transition",
                  onlyFailed ? "text-seal" : "text-slate hover:text-ink",
                )}
              >
                {lang === "en" ? "Failures only" : "只看失败"}
              </button>
            </div>

            <div className="mt-3 border border-line">
              {cases.map((item) => (
                <div
                  key={item.id}
                  className="grid gap-2 border-b border-line/60 px-3 py-3 last:border-b-0 sm:grid-cols-[54px_1fr_120px]"
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className={clsx(
                        "flex h-4 w-4 items-center justify-center",
                        item.ok ? "bg-moss/10 text-moss" : "bg-seal/10 text-seal",
                      )}
                    >
                      {item.ok ? <Check size={9} /> : <X size={9} />}
                    </span>
                    <span className="font-mono text-[8px] text-slate">{item.id}</span>
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-[9.5px] text-ink/70">{item.text}</div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {item.expected.length === 0 && (
                        <span className="font-mono text-[7px] uppercase tracking-wider text-slate">
                          negative
                        </span>
                      )}
                      {item.expected.map((rule) => (
                        <span key={`e-${rule}`} className="bg-moss/10 px-1 py-0.5 font-mono text-[7px] text-moss">
                          E:{rule}
                        </span>
                      ))}
                      {item.predicted.map((rule) => (
                        <span
                          key={`p-${rule}`}
                          className={clsx(
                            "px-1 py-0.5 font-mono text-[7px]",
                            item.expected.includes(rule)
                              ? "bg-moss/10 text-moss"
                              : "bg-seal/10 text-seal",
                          )}
                        >
                          P:{rule}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="text-right font-mono text-[8px] uppercase tracking-wider text-slate">
                    {item.ok ? "pass" : "review"}
                  </div>
                </div>
              ))}
              {cases.length === 0 && (
                <div className="px-3 py-8 text-center text-[10px] text-slate">
                  {lang === "en" ? "No failure cases" : "没有失败样本"}
                </div>
              )}
            </div>
            {!showAll && report.details.length > 10 && (
              <button
                onClick={() => setShowAll(true)}
                className="mt-2 font-mono text-[8px] uppercase tracking-wider text-slate hover:text-ink"
              >
                {lang === "en" ? `Show all ${report.details.length}` : `展开全部 ${report.details.length} 条`}
              </button>
            )}
          </section>
        </div>

        <aside className="space-y-5">
          <div className="border border-line bg-paper-3 p-4">
            <div className="rule-label">Real-world labels</div>
            <p className="mt-2 text-[10px] leading-5 text-slate">
              {lang === "en"
                ? "Real-world labels are not another model run: prepare redacted contracts plus lawyer labels, replace "
                : "真实回标不是“再跑一遍模型”，而是准备脱敏合同 + 律师标注，替换 "}
              <code className="mx-1 bg-ink/[0.05] px-1 py-0.5 font-mono text-[8px]">
                evaluation/gold.json
              </code>
              {lang === "en" ? " and run the same evaluation." : "，再运行同一套评估。"}
            </p>
            <pre className="mt-3 overflow-x-auto bg-ink px-3 py-2.5 font-mono text-[7.5px] leading-5 text-paper/70">
{`[
  {
    "id": "R-001",
    "text": "乙方承担无限连带责任",
    "expected": ["R-001"],
    "type": "服务合同"
  }
]`}
            </pre>
            <div className="mt-2 font-mono text-[7px] uppercase tracking-wider text-slate">
              见 docs/09 · 赛后 90 天计划
            </div>
          </div>

          <div className="border-l-2 border-seal pl-3">
            <div className="rule-label text-seal">Interpretation</div>
            <p className="mt-1.5 text-[9.5px] leading-5 text-slate">
              {lang === "en"
                ? "High precision means fewer false positives; high recall means fewer misses; grounding means every risk can be traced to the text. Read all three together."
                : "高 Precision 说明误报少；高 Recall 说明漏报少；Grounding 说明每条风险能否指回原文。三个指标必须一起看，不能用一个“准确率”概括。"}
            </p>
          </div>

          <div className="border border-line px-4 py-3">
            <div className="rule-label">Last run</div>
            <div className="mt-1.5 font-mono text-[9px] text-ink/70">
              {formatDateTime(report.generated_at)}
            </div>
            <div className="mt-0.5 font-mono text-[7.5px] uppercase tracking-wider text-slate">
              {report.dataset}
            </div>
          </div>
        </aside>
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-[70] -translate-x-1/2 border border-ink bg-ink px-3.5 py-2 text-[10.5px] text-paper">
          {toast}
        </div>
      )}
    </div>
  );
}
