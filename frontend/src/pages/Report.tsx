import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  Download,
  Loader2,
  Printer,
  ShieldAlert,
} from "lucide-react";
import { api } from "../lib/api";
import type { ContractDetail, Finding } from "../lib/types";
import { Logo } from "../components/Logo";
import { RiskGauge } from "../components/RiskGauge";
import { SeverityBadge } from "../components/Badges";
import {
  clauseLabel,
  clauseRef,
  formatDateTime,
  formatDuration,
  riskLabels,
  severityLabels,
} from "../lib/format";

export function ReportPage() {
  const { id } = useParams();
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
    anchor.download = `契约盾-${contract?.title ?? "合同"}-审查报告.md`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper">
        <Loader2 className="h-5 w-5 animate-spin text-gold" />
      </div>
    );
  }

  if (error || !contract) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-paper px-6 text-center">
        <ShieldAlert size={26} className="text-rust" />
        <h1 className="mt-3 font-display text-xl font-semibold">报告加载失败</h1>
        <p className="mt-2 text-[12px] text-slate">{error}</p>
        <Link to="/app/contracts" className="btn-primary mt-5">
          返回列表
        </Link>
      </div>
    );
  }

  const findings = [...contract.findings].sort((a, b) => {
    const rank = { critical: 0, high: 1, medium: 2, low: 3 };
    return rank[a.severity] - rank[b.severity];
  });
  const major = findings.filter((item) => ["critical", "high"].includes(item.severity));
  const minor = findings.filter((item) => !["critical", "high"].includes(item.severity));
  const clauseOf = (finding: Finding) =>
    contract.clauses.find((clause) => clause.id === finding.clause_id);

  return (
    <div className="fixed inset-0 z-[80] overflow-y-auto bg-paper print:static print:overflow-visible">
      <div className="no-print sticky top-0 z-10 border-b border-ink/10 bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-5">
          <Link
            to={`/app/contracts/${contract.id}`}
            className="inline-flex items-center gap-1.5 text-[11px] text-slate hover:text-ink"
          >
            <ArrowLeft size={13} />
            返回合同详情
          </Link>
          <div className="flex items-center gap-2">
            <button onClick={download} className="btn-ghost !py-1.5 text-[11px]">
              <Download size={13} />
              下载 Markdown
            </button>
            <button onClick={() => window.print()} className="btn-primary !py-1.5 text-[11px]">
              <Printer size={13} />
              打印 / 导出 PDF
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 py-8 print:px-0 print:py-0">
        <article className="print-page rounded-2xl border border-ink/10 bg-white px-8 py-10 shadow-card print:rounded-none sm:px-12 sm:py-14">
          <header className="flex items-start justify-between border-b border-ink/10 pb-6">
            <div>
              <Logo />
              <div className="mt-4 text-[10px] font-semibold uppercase tracking-[0.22em] text-slate">
                Contract Risk Review
              </div>
              <h1 className="mt-1.5 font-display text-[26px] font-semibold leading-tight">
                合同风险审查报告
              </h1>
            </div>
            <div className="text-right text-[9.5px] leading-5 text-slate">
              <div>报告编号</div>
              <div className="font-medium text-ink">CG-{String(contract.id).padStart(5, "0")}</div>
              <div className="mt-2">生成时间</div>
              <div className="font-medium text-ink">{formatDateTime(contract.analyzed_at)}</div>
            </div>
          </header>

          <section className="mt-6 grid grid-cols-2 gap-x-8 gap-y-3 text-[10.5px] sm:grid-cols-3">
            {[
              ["合同名称", contract.title],
              ["相对方", contract.counterparty || "未填写"],
              ["合同类型", contract.contract_type],
              ["审查引擎", contract.provider.startsWith("maas") ? "华为云 MaaS" : "规则引擎 + Mock"],
              ["模型版本", contract.model],
              ["审查耗时", formatDuration(contract.analysis_ms)],
            ].map(([label, value]) => (
              <div key={label}>
                <div className="text-[8.5px] uppercase tracking-wider text-slate">{label}</div>
                <div className="mt-0.5 font-medium leading-5 text-ink/80">{value}</div>
              </div>
            ))}
          </section>

          <section className="mt-8 grid gap-6 rounded-2xl border border-ink/[0.08] bg-paper/50 p-5 sm:grid-cols-[auto_1fr] sm:items-center">
            <RiskGauge score={contract.risk_score} level={contract.risk_level} size={132} />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-ink px-2.5 py-1 text-[10px] font-medium text-paper">
                  {riskLabels[contract.risk_level]}
                </span>
                <span className="text-[10px] text-slate">
                  共 {findings.length} 项风险 · {major.length} 项需优先处理
                </span>
              </div>
              <p className="mt-2.5 text-[11px] leading-6 text-ink/65">{contract.summary}</p>
              <p className="mt-2 text-[10.5px] leading-5 text-slate">{contract.overall_advice}</p>
            </div>
          </section>

          <section className="mt-8">
            <div className="flex items-center gap-2">
              <span className="h-4 w-1 rounded-full bg-rust" />
              <h2 className="font-display text-[17px] font-semibold">一、核心风险与修订建议</h2>
            </div>
            <div className="mt-4 space-y-4">
              {major.map((finding, index) => {
                const clause = clauseOf(finding);
                return (
                  <div
                    key={finding.id}
                    className="break-inside-avoid rounded-xl border border-ink/[0.08] p-4"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-[13px] font-semibold text-ink/30">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <SeverityBadge severity={finding.severity} />
                      <h3 className="text-[12px] font-semibold">{finding.title}</h3>
                      <span className="ml-auto text-right text-[9px] text-slate">
                        {clause ? clauseLabel(clause) : "全文"}
                      </span>
                    </div>
                    <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                      <div>
                        <div className="text-[8.5px] uppercase tracking-wider text-slate">风险说明</div>
                        <p className="mt-1 text-[10px] leading-5 text-ink/65">{finding.description}</p>
                      </div>
                      <div>
                        <div className="text-[8.5px] uppercase tracking-wider text-slate">原文依据</div>
                        <p className="mt-1 rounded-lg bg-paper px-2.5 py-2 text-[9.5px] leading-5 text-ink/60">
                          “{finding.evidence}”
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 rounded-lg border border-moss/15 bg-moss/[0.04] px-3 py-2">
                      <div className="text-[8.5px] font-semibold uppercase tracking-wider text-moss">
                        建议修订
                      </div>
                      <p className="mt-1 text-[9.5px] leading-5 text-ink/70">{finding.suggestion}</p>
                    </div>
                    <div className="mt-2 grid gap-2 text-[9px] leading-5 text-slate sm:grid-cols-2">
                      <p>
                        <span className="font-semibold text-[#8A6A2F]">谈判话术：</span>
                        {finding.negotiation}
                      </p>
                      <p>
                        <span className="font-semibold text-rust/80">让步底线：</span>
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
              <div className="flex items-center gap-2">
                <span className="h-4 w-1 rounded-full bg-gold" />
                <h2 className="font-display text-[17px] font-semibold">二、其他风险提示</h2>
              </div>
              <table className="mt-4 w-full border-collapse text-left text-[9.5px]">
                <thead>
                  <tr className="border-b border-ink/10 text-[8.5px] uppercase tracking-wider text-slate">
                    <th className="py-2 pr-2 font-medium">风险项</th>
                    <th className="px-2 py-2 font-medium">等级</th>
                    <th className="px-2 py-2 font-medium">位置</th>
                    <th className="px-2 py-2 font-medium">修订要点</th>
                  </tr>
                </thead>
                <tbody>
                  {minor.map((finding) => {
                    const clause = clauseOf(finding);
                    return (
                      <tr key={finding.id} className="border-b border-ink/[0.05] align-top">
                        <td className="py-2 pr-2 font-medium text-ink/75">{finding.title}</td>
                        <td className="px-2 py-2">{severityLabels[finding.severity]}</td>
                        <td className="px-2 py-2 whitespace-nowrap">
                          {clause ? clauseRef(clause) : "全文"}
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
            <div className="flex items-center gap-2">
              <span className="h-4 w-1 rounded-full bg-moss" />
              <h2 className="font-display text-[17px] font-semibold">三、签署前检查清单</h2>
            </div>
            <div className="mt-3 grid gap-2 text-[10px] sm:grid-cols-2">
              {[
                "核对签约主体名称、统一社会信用代码与盖章主体一致",
                "确认合同金额、税率、发票类型与付款节点",
                "将双方确认的附件、SOW、SLA 作为合同组成部分",
                "对高风险条款完成修订并留存版本记录",
                "确认数据安全与个人信息保护责任边界",
                "重大合同提交执业律师复核",
              ].map((item) => (
                <div key={item} className="flex items-start gap-2 rounded-lg bg-paper/60 px-2.5 py-2">
                  <span className="mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border border-ink/15">
                    <Check size={8} className="text-moss" />
                  </span>
                  {item}
                </div>
              ))}
            </div>
          </section>

          <footer className="mt-10 border-t border-ink/10 pt-4 text-[8.5px] leading-5 text-slate">
            <p>
              本报告由契约盾 ContractGuard 基于合同文本自动生成，仅为风险提示，不构成正式法律意见。
              重大交易请由执业律师结合交易背景复核。
            </p>
            <p className="mt-1">
              审查引擎：{contract.provider} / {contract.model} · 规则库版本 v1.0 · 报告编号
              CG-{String(contract.id).padStart(5, "0")}
            </p>
          </footer>
        </article>
      </div>
    </div>
  );
}
