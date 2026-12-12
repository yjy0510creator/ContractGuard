import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Check, Download, Loader2, Printer, ShieldAlert } from "lucide-react";
import { api } from "../lib/api";
import type { ContractDetail, Finding, Severity } from "../lib/types";
import { Logo } from "../components/Logo";
import { useI18n } from "../lib/i18n";
import {
  clauseLabel,
  clauseRef,
  formatDateTime,
  formatDuration,
  riskLabels,
  severityLabels,
} from "../lib/format";

const severityStyle: Record<Severity, string> = {
  critical: "border-seal text-seal",
  high: "border-amber text-amber",
  medium: "border-ochre text-ochre",
  low: "border-moss text-moss",
};

function Sev({ severity }: { severity: Severity }) {
  const { t } = useI18n();
  return (
    <span
      className={`inline-flex border px-1.5 py-0.5 font-mono text-[7.5px] uppercase tracking-wider ${severityStyle[severity]}`}
    >
      {t(`risk.${severity}`)}
    </span>
  );
}

export function ReportPage() {
  const { id } = useParams();
  const { lang } = useI18n();
  const contractId = Number(id);
  const [contract, setContract] = useState<ContractDetail | null>(null);
  const [markdown, setMarkdown] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api.contract(contractId), api.report(contractId)])
      .then(([detail, report]) => {
        setContract(detail);
        setMarkdown(report.markdown);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "报告加载失败"))
      .finally(() => setLoading(false));
  }, [contractId]);

  const download = () => {
    if (!markdown) return;
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = lang === "en"
      ? `ContractGuard-${contract?.title ?? "contract"}-review.md`
      : `契约盾-${contract?.title ?? "合同"}-审查报告.md`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper">
        <Loader2 className="h-5 w-5 animate-spin text-seal" />
      </div>
    );
  }

  if (error || !contract) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-paper px-6 text-center">
        <ShieldAlert size={24} className="text-seal" />
        <h1 className="mt-3 font-display text-xl font-semibold">
          {lang === "en" ? "Failed to load report" : "报告加载失败"}
        </h1>
        <p className="mt-2 text-[11.5px] text-slate">{error}</p>
        <Link to="/app/contracts" className="btn-primary mt-5">
          {lang === "en" ? "Back to contracts" : "返回列表"}
        </Link>
      </div>
    );
  }

  const rank = { critical: 0, high: 1, medium: 2, low: 3 };
  const findings = [...contract.findings].sort((a, b) => rank[a.severity] - rank[b.severity]);
  const major = findings.filter((item) => ["critical", "high"].includes(item.severity));
  const minor = findings.filter((item) => !["critical", "high"].includes(item.severity));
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
  const clauseOf = (finding: Finding) =>
    contract.clauses.find((clause) => clause.id === finding.clause_id);

  return (
    <div className="fixed inset-0 z-[80] overflow-y-auto bg-paper print:static print:overflow-visible">
      <div className="no-print sticky top-0 z-10 border-b border-line bg-paper/92 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-5">
          <Link
            to={`/app/contracts/${contract.id}`}
            className="inline-flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-wider text-slate hover:text-ink"
          >
            <ArrowLeft size={11} />
            Back to review
          </Link>
          <div className="flex items-center gap-2">
            <button onClick={download} className="btn-ghost !py-1.5 text-[10.5px]">
              <Download size={12} />
              {lang === "en" ? "Download Markdown" : "下载 Markdown"}
            </button>
            <button onClick={() => window.print()} className="btn-primary !py-1.5 text-[10.5px]">
              <Printer size={12} />
              {lang === "en" ? "Print / PDF" : "打印 / PDF"}
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 py-8 print:px-0 print:py-0">
        <article className="print-page border border-line bg-paper-3 px-8 py-10 shadow-[0_30px_80px_rgba(17,19,21,0.10)] print:border-0 print:shadow-none sm:px-12 sm:py-14">
          <header className="flex items-start justify-between border-b border-ink/20 pb-6">
            <div>
              <Logo />
              <div className="mt-5 font-mono text-[8px] uppercase tracking-[0.22em] text-slate">
                Contract risk review
              </div>
              <h1 className="mt-1.5 font-display text-[30px] font-semibold leading-tight tracking-[-0.02em]">
                {lang === "en" ? "Contract risk review" : "合同风险审查报告"}
              </h1>
            </div>
            <div className="text-right">
              <div className="seal-stamp text-[18px]">契</div>
              <div className="mt-4 font-mono text-[7.5px] uppercase tracking-wider text-slate">
                Report no.
              </div>
              <div className="mt-0.5 font-mono text-[9px]">CG-{String(contract.id).padStart(5, "0")}</div>
              <div className="mt-2 font-mono text-[7.5px] uppercase tracking-wider text-slate">
                Generated
              </div>
              <div className="mt-0.5 font-mono text-[8.5px]">{formatDateTime(contract.analyzed_at)}</div>
            </div>
          </header>

          <section className="mt-6 grid grid-cols-2 gap-x-8 gap-y-3 border-b border-line pb-5 text-[9.5px] sm:grid-cols-3">
            {[
              [lang === "en" ? "Contract" : "合同名称", contract.title],
              [lang === "en" ? "Counterparty" : "相对方", contract.counterparty || (lang === "en" ? "Not provided" : "未填写")],
              [lang === "en" ? "Type" : "合同类型", contract.contract_type],
              [lang === "en" ? "Engine" : "审查引擎", contract.provider.startsWith("maas") ? "Huawei Cloud MaaS" : lang === "en" ? "Rules + Mock" : "规则引擎 + Mock"],
              [lang === "en" ? "Model" : "模型版本", contract.model],
              [lang === "en" ? "Duration" : "审查耗时", formatDuration(contract.analysis_ms)],
            ].map(([label, value]) => (
              <div key={label}>
                <div className="font-mono text-[7px] uppercase tracking-wider text-slate">{label}</div>
                <div className="mt-0.5 font-medium leading-5 text-ink/80">{value}</div>
              </div>
            ))}
          </section>

          <section className="mt-6 grid gap-6 border border-line bg-paper px-5 py-5 sm:grid-cols-[140px_1fr] sm:items-start">
            <div>
              <div className="font-mono text-[7.5px] uppercase tracking-wider text-slate">Risk score</div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className={`font-display text-[54px] font-semibold leading-none tracking-[-0.04em] ${riskText}`}>
                  {contract.risk_score}
                </span>
                <span className="font-mono text-[8px] text-slate">/ 100</span>
              </div>
              <div className={`mt-2 inline-flex border px-2 py-0.5 font-mono text-[8px] uppercase tracking-wider ${riskBorder} ${riskText}`}>
                {lang === "en" ? contract.risk_level : riskLabels[contract.risk_level]}
              </div>
            </div>
            <div>
              <div className="font-mono text-[7.5px] uppercase tracking-wider text-slate">
                Executive summary
              </div>
              <p className="mt-1.5 font-display text-[11.5px] leading-6 text-ink/75">{contract.summary}</p>
              <p className="mt-2 text-[9.5px] leading-5 text-slate">{contract.overall_advice}</p>
              <div className="mt-3 font-mono text-[8px] uppercase tracking-wider text-slate">
                {findings.length} findings / {major.length} priority
              </div>
            </div>
          </section>

          <section className="mt-8">
            <div className="flex items-center gap-3 border-b border-ink/20 pb-2">
              <span className="font-mono text-[9px] text-seal">01</span>
              <h2 className="font-display text-[18px] font-semibold">
                {lang === "en" ? "Key risks and redlines" : "核心风险与修订建议"}
              </h2>
            </div>
            <div className="mt-2">
              {major.map((finding, index) => {
                const clause = clauseOf(finding);
                return (
                  <div key={finding.id} className="break-inside-avoid border-b border-line py-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[9px] text-slate/60">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <Sev severity={finding.severity} />
                      <h3 className="font-display text-[13px] font-semibold">{finding.title}</h3>
                      <span className="ml-auto font-mono text-[8px] text-slate">
                        {clause ? clauseLabel(clause) : lang === "en" ? "Entire contract" : "全文"}
                      </span>
                    </div>
                    <div className="mt-2.5 grid gap-4 sm:grid-cols-2">
                      <div>
                        <div className="font-mono text-[7px] uppercase tracking-wider text-slate">
                          {lang === "en" ? "Risk note" : "风险说明"}
                        </div>
                        <p className="mt-1 font-display text-[9.5px] leading-5 text-ink/65">
                          {finding.description}
                        </p>
                      </div>
                      <div>
                        <div className="font-mono text-[7px] uppercase tracking-wider text-slate">
                          {lang === "en" ? "Contract evidence" : "原文依据"}
                        </div>
                        <p className="mt-1 border-l border-seal/50 pl-2 font-display text-[9px] leading-5 text-ink/60">
                          “{finding.evidence}”
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 border border-moss/25 bg-moss/[0.035] px-3 py-2.5">
                      <div className="font-mono text-[7px] uppercase tracking-wider text-moss">
                        {lang === "en" ? "Suggested redline" : "建议修订"}
                      </div>
                      <p className="mt-1 font-display text-[9.5px] leading-5 text-ink/70">{finding.suggestion}</p>
                    </div>
                    <div className="mt-2 grid gap-2 text-[8.5px] leading-5 text-slate sm:grid-cols-2">
                      <p>
                        <span className="font-medium text-ochre">
                          {lang === "en" ? "Negotiation: " : "谈判话术："}
                        </span>
                        {finding.negotiation}
                      </p>
                      <p>
                        <span className="font-medium text-seal">
                          {lang === "en" ? "Fallback: " : "让步底线："}
                        </span>
                        {finding.fallback}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {minor.length > 0 && (
            <section className="mt-8 break-inside-avoid">
              <div className="flex items-center gap-3 border-b border-ink/20 pb-2">
                <span className="font-mono text-[9px] text-seal">02</span>
                <h2 className="font-display text-[18px] font-semibold">
                  {lang === "en" ? "Other risks" : "其他风险提示"}
                </h2>
              </div>
              <table className="mt-3 w-full border-collapse text-left text-[9px]">
                <thead>
                  <tr className="border-b border-line font-mono text-[7px] uppercase tracking-wider text-slate">
                    <th className="py-2 pr-2 font-medium">{lang === "en" ? "Risk" : "风险项"}</th>
                    <th className="px-2 py-2 font-medium">{lang === "en" ? "Severity" : "等级"}</th>
                    <th className="px-2 py-2 font-medium">{lang === "en" ? "Location" : "位置"}</th>
                    <th className="px-2 py-2 font-medium">{lang === "en" ? "Redline" : "修订要点"}</th>
                  </tr>
                </thead>
                <tbody>
                  {minor.map((finding) => {
                    const clause = clauseOf(finding);
                    return (
                      <tr key={finding.id} className="border-b border-line/60 align-top">
                        <td className="py-2 pr-2 font-medium text-ink/75">{finding.title}</td>
                        <td className="px-2 py-2">{severityLabels[finding.severity]}</td>
                        <td className="whitespace-nowrap px-2 py-2">
                          {clause ? clauseRef(clause) : lang === "en" ? "Entire contract" : "全文"}
                        </td>
                        <td className="px-2 py-2 text-slate">{finding.suggestion.slice(0, 90)}…</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>
          )}

          <section className="mt-8 break-inside-avoid">
            <div className="flex items-center gap-3 border-b border-ink/20 pb-2">
              <span className="font-mono text-[9px] text-seal">03</span>
              <h2 className="font-display text-[18px] font-semibold">
                {lang === "en" ? "Pre-signing checklist" : "签署前检查清单"}
              </h2>
            </div>
            <div className="mt-3 grid gap-2 text-[9.5px] sm:grid-cols-2">
              {(lang === "en"
                ? [
                    "Verify the contracting entity and signatory authority",
                    "Confirm fees, taxes, invoicing and payment milestones",
                    "Attach the agreed SOW, SLA and annexes",
                    "Complete redlines for high-risk clauses and keep a version record",
                    "Confirm data security and privacy responsibility boundaries",
                    "Have material contracts reviewed by qualified counsel",
                  ]
                : [
                    "核对签约主体名称、统一社会信用代码与盖章主体一致",
                    "确认合同金额、税率、发票类型与付款节点",
                    "将双方确认的附件、SOW、SLA 作为合同组成部分",
                    "对高风险条款完成修订并留存版本记录",
                    "确认数据安全与个人信息保护责任边界",
                    "重大合同提交执业律师复核",
                  ]
              ).map((item) => (
                <div key={item} className="flex items-start gap-2 border border-line px-2.5 py-2">
                  <span className="mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center border border-ink/20">
                    <Check size={8} className="text-moss" />
                  </span>
                  {item}
                </div>
              ))}
            </div>
          </section>

          <footer className="mt-10 border-t border-ink/20 pt-4 text-[8px] leading-5 text-slate">
            <p>
              {lang === "en"
                ? "This report is generated by ContractGuard from the contract text. It is a risk summary, not formal legal advice. Have material transactions reviewed by qualified counsel in context."
                : "本报告由契约盾 ContractGuard 基于合同文本自动生成，仅为风险提示，不构成正式法律意见。重大交易请由执业律师结合交易背景复核。"}
            </p>
            <div className="mt-2 flex items-center justify-between">
              <span>
                {contract.provider} / {contract.model} · Rule library v1.0
              </span>
              <span className="font-mono">CG-{String(contract.id).padStart(5, "0")}</span>
            </div>
          </footer>
        </article>
      </div>
    </div>
  );
}
