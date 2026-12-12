import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Minus,
  Quote,
  X,
} from "lucide-react";
import { Logo } from "../components/Logo";
import { LanguageToggle, useI18n } from "../lib/i18n";

const proof = [
  ["22", "条审查规则"],
  ["17", "类高频风险"],
  ["90s", "单份合同初筛"],
  ["Apache-2.0", "开源协议"],
];

const clauses = [
  {
    no: "01",
    quote: "“甲方有权随时解除，无需承担任何责任。”",
    label: "单方解除",
    consequence: "已投入的人力、采购与排期，无法回收。",
  },
  {
    no: "02",
    quote: "“乙方就本合同项下义务承担无限连带责任。”",
    label: "无限责任",
    consequence: "一次事故，可能击穿全年利润。",
  },
  {
    no: "03",
    quote: "“一切成果的知识产权归甲方所有。”",
    label: "知识产权",
    consequence: "背景技术、通用组件被一并转让。",
  },
];

const clausesEn = [
  {
    no: "01",
    quote: "“The Client may terminate at any time without liability.”",
    label: "Unilateral termination",
    consequence: "Committed people, procurement and schedule cannot be recovered.",
  },
  {
    no: "02",
    quote: "“The Supplier assumes unlimited joint and several liability.”",
    label: "Unlimited liability",
    consequence: "One incident can wipe out a year of profit.",
  },
  {
    no: "03",
    quote: "“All intellectual property in the deliverables belongs to the Client.”",
    label: "Intellectual property",
    consequence: "Background technology and reusable components are transferred too.",
  },
];

const stepsEn = [
  {
    no: "01",
    title: "Upload a contract",
    text: "PDF, DOCX or TXT; parse clauses, parties and contract type automatically.",
  },
  {
    no: "02",
    title: "Dual-engine review",
    text: "22 rules cover deterministic risks; the legal model handles context and exceptions.",
  },
  {
    no: "03",
    title: "Get actionable advice",
    text: "Evidence, redlines, negotiation language and fallback positions — together.",
  },
  {
    no: "04",
    title: "Revise and compare",
    text: "V1 vs V2: resolved, remaining and newly introduced risks, with score changes.",
  },
];

const compareRowsEn = [
  ["Clause-level location and citations", false, true],
  ["Deterministic rules + semantic review", false, true],
  ["Redlines / negotiation language / fallback", false, true],
  ["Company-specific review playbook", false, true],
  ["Version comparison and audit trail", false, true],
  ["Private deployment / open-source audit", false, true],
];

const cloudRowsEn = [
  ["MaaS", "Semantic review, risk explanations, negotiation language", "Intelligence"],
  ["RDS PostgreSQL", "Contracts, clauses, risks, reviews, audit logs", "Data"],
  ["Redis (DCS)", "Dashboard cache, Q&A rate limiting", "Data"],
  ["OBS", "Original files, private bucket + encryption", "Storage"],
  ["CCE / SWR / ELB", "Containers, image registry, HTTPS ingress", "Runtime"],
  ["CodeArts", "Agent + Skills + Pipeline, from code to production", "Engineering"],
];

const steps = [
  {
    no: "01",
    title: "上传合同",
    text: "PDF / DOCX / TXT，自动识别条款结构、签约主体与合同类型。",
  },
  {
    no: "02",
    title: "双引擎审查",
    text: "22 条规则负责确定性风险，法律大模型负责语义、上下文与例外。",
  },
  {
    no: "03",
    title: "拿到可执行建议",
    text: "原文依据、修订文本、谈判话术、让步底线，四项一起交付。",
  },
  {
    no: "04",
    title: "改完再比一次",
    text: "V1 / V2 自动对比：已解决、仍存在、新引入，评分变化一目了然。",
  },
];

const compareRows = [
  ["条款级定位与原文依据", false, true],
  ["确定性规则 + 语义复核", false, true],
  ["修订文本 / 谈判话术 / 底线", false, true],
  ["企业专属审查 Playbook", false, true],
  ["版本对比与审查留痕", false, true],
  ["可私有化 / 开源审计", false, true],
];

const cloudRows = [
  ["MaaS", "合同语义复核、风险解释、谈判话术", "智能层"],
  ["RDS PostgreSQL", "合同、条款、风险、审查记录、审计日志", "数据层"],
  ["Redis (DCS)", "仪表盘缓存、问答限流", "数据层"],
  ["OBS", "合同原文件，私有桶 + 加密", "存储层"],
  ["CCE / SWR / ELB", "容器部署、镜像仓库、HTTPS 入口", "运行层"],
  ["CodeArts", "Agent + Skills + Pipeline，开发到上线", "研发层"],
];

function DocumentPreview() {
  return (
    <div className="relative mx-auto w-full max-w-[470px]">
      <div className="absolute -left-5 top-10 hidden h-24 w-px bg-seal/60 sm:block" />
      <div className="absolute -left-7 top-10 hidden h-1.5 w-1.5 bg-seal sm:block" />

      <div className="relative border border-line bg-paper-3 px-6 py-6 shadow-[0_30px_80px_rgba(17,19,21,0.13)] sm:px-8 sm:py-8">
        <div className="flex items-start justify-between border-b border-line pb-4">
          <div>
            <div className="font-mono text-[8px] uppercase tracking-[0.2em] text-slate">
              Review File / CG-00001
            </div>
            <div className="mt-2 font-display text-[17px] font-semibold leading-6">
              恒泰商业集团 SaaS
              <br />
              服务采购合同
            </div>
          </div>
          <div className="seal-stamp text-[15px]">契</div>
        </div>

        <div className="mt-5 flex items-baseline gap-2">
          <span className="font-mono text-[9px] text-slate">第 11 条</span>
          <span className="font-display text-[14px] font-semibold">违约责任</span>
        </div>

        <p className="mt-3 font-display text-[11.5px] leading-[2] text-ink/75">
          11.1 任何一方违反本合同约定，应赔偿守约方因此遭受的一切损失，
          包括但不限于直接损失、间接损失、可得利益损失及第三方索赔。
        </p>
        <p className="mt-2 font-display text-[11.5px] leading-[2] text-ink/75">
          11.4 乙方就本合同项下义务承担
          <span className="strike-original mx-1 text-seal">无限连带责任</span>
          。
        </p>

        <div className="mt-4 border-l-2 border-seal bg-seal/[0.035] px-3 py-2.5">
          <div className="font-mono text-[8px] uppercase tracking-[0.16em] text-seal">
            Margin note / 批注 01
          </div>
          <p className="mt-1.5 font-display text-[10.5px] leading-5 text-ink/70">
            责任无上限。建议删除“无限连带”，增加累计赔偿上限，并排除间接损失。
          </p>
        </div>

        <div className="mt-4 border border-moss/25 bg-moss/[0.035] px-3 py-2.5">
          <div className="font-mono text-[8px] uppercase tracking-[0.16em] text-moss">
            Suggested redline
          </div>
          <p className="mt-1.5 font-display text-[10.5px] leading-5 text-ink/70">
            乙方累计赔偿责任不超过
            <span className="underline-suggest mx-1 font-semibold text-moss">
              甲方已支付合同价款的 100%
            </span>
            ，并排除间接损失与第三方索赔。
          </p>
        </div>

        <div className="mt-5 flex items-end justify-between border-t border-line pt-4">
          <div>
            <div className="font-mono text-[8px] uppercase tracking-[0.16em] text-slate">
              Risk score
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-display text-[34px] font-semibold leading-none text-seal">
                35
              </span>
              <span className="font-mono text-[8px] text-slate">/ 100</span>
            </div>
          </div>
          <div className="text-right">
            <div className="font-mono text-[8px] uppercase tracking-[0.16em] text-slate">
              Reviewer
            </div>
            <div className="mt-1 font-display text-[10px] text-ink/70">契约盾 · 2026.12</div>
          </div>
        </div>
      </div>


    </div>
  );
}

function WorkbenchMock() {
  return (
    <div className="border border-line bg-paper-2 p-3 sm:p-5">
      <div className="border border-line bg-paper-3">
        <div className="flex items-center justify-between border-b border-line px-3 py-2">
          <div className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 bg-seal/70" />
            <span className="h-1.5 w-1.5 bg-line" />
            <span className="h-1.5 w-1.5 bg-line" />
          </div>
          <div className="font-mono text-[8px] uppercase tracking-[0.18em] text-slate">
            Review workbench / live
          </div>
          <div className="font-mono text-[8px] text-slate">CG-00001</div>
        </div>
        <div className="grid grid-cols-[90px_1fr_120px] text-left sm:grid-cols-[130px_1fr_190px]">
          <div className="border-r border-line p-2 sm:p-3">
            <div className="font-mono text-[7px] uppercase tracking-wider text-slate">
              Clauses
            </div>
            <div className="mt-2 space-y-1.5">
              {["01 定义", "04 付款", "06 解除", "11 违约", "14 排他"].map((item, index) => (
                <div
                  key={item}
                  className={`flex items-center gap-1.5 border-l px-1.5 py-1 text-[7px] sm:text-[8px] ${
                    index === 3
                      ? "border-seal bg-seal/[0.05] text-ink"
                      : "border-transparent text-slate"
                  }`}
                >
                  <span className={`h-1 w-1 ${index === 3 ? "bg-seal" : "bg-line"}`} />
                  {item}
                </div>
              ))}
            </div>
          </div>
          <div className="p-3 sm:p-5">
            <div className="font-mono text-[7px] uppercase tracking-wider text-slate">
              Contract text / 第 11 条
            </div>
            <div className="mt-2 space-y-2">
              <div className="h-1.5 w-11/12 bg-ink/10" />
              <div className="h-1.5 w-full bg-ink/10" />
              <div className="h-1.5 w-4/5 bg-ink/10" />
              <div className="my-3 border-l-2 border-seal bg-seal/[0.04] px-2 py-1.5">
                <div className="h-1.5 w-10/12 bg-seal/25" />
                <div className="mt-1.5 h-1.5 w-7/12 bg-seal/15" />
              </div>
              <div className="h-1.5 w-11/12 bg-ink/10" />
              <div className="h-1.5 w-3/4 bg-ink/10" />
            </div>
            <div className="mt-4 flex items-center gap-2 font-mono text-[7px] text-slate">
              <span className="border border-seal px-1 py-0.5 text-seal">极高</span>
              责任范围无上限
            </div>
          </div>
          <div className="border-l border-line bg-paper p-2 sm:p-3">
            <div className="font-mono text-[7px] uppercase tracking-wider text-slate">
              Annotation
            </div>
            <div className="mt-2 font-display text-[9px] font-semibold leading-4">
              责任范围无上限
            </div>
            <div className="mt-1 space-y-1">
              <div className="h-1 w-full bg-ink/10" />
              <div className="h-1 w-10/12 bg-ink/10" />
              <div className="h-1 w-8/12 bg-ink/10" />
            </div>
            <div className="mt-2 border border-moss/20 bg-moss/[0.04] p-1.5">
              <div className="h-1 w-9/12 bg-moss/25" />
              <div className="mt-1 h-1 w-11/12 bg-moss/15" />
            </div>
            <div className="mt-2 flex gap-1">
              <span className="border border-ink/20 px-1 py-0.5 text-[6px] text-slate">忽略</span>
              <span className="bg-ink px-1 py-0.5 text-[6px] text-paper">已解决</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function WorkbenchPreview() {
  return (
    <div className="border border-line bg-paper-2 p-2 sm:p-3">
      <div className="border border-line bg-paper-3">
        <img
          src="/workbench.png"
          alt="契约盾合同审阅台：左侧条款索引、中间合同原文、右侧批注与修订"
          className="block w-full"
        />
      </div>
    </div>
  );
}

export function Landing() {
  const { lang } = useI18n();
  const clauseItems = lang === "en" ? clausesEn : clauses;
  const stepItems = lang === "en" ? stepsEn : steps;
  const compareItems = lang === "en" ? compareRowsEn : compareRows;
  const cloudItems = lang === "en" ? cloudRowsEn : cloudRows;
  return (
    <div className="min-h-screen bg-paper">
      <header className="sticky top-0 z-50 border-b border-line bg-paper/92 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between px-5 lg:px-8">
          <Link to="/">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-8 text-[11px] text-slate md:flex">
            <a href="#problem" className="transition hover:text-ink">
              {lang === "en" ? "Problem" : "问题"}
            </a>
            <a href="#method" className="transition hover:text-ink">
              {lang === "en" ? "Method" : "方法"}
            </a>
            <a href="#workbench" className="transition hover:text-ink">
              {lang === "en" ? "Workbench" : "审阅台"}
            </a>
            <a href="#cloud" className="transition hover:text-ink">
              {lang === "en" ? "Huawei Cloud" : "华为云"}
            </a>
          </nav>
          <div className="flex items-center gap-3">
            <LanguageToggle compact />
            <Link to="/app" className="hidden font-mono text-[9px] uppercase tracking-wider text-slate sm:block">
              {lang === "en" ? "Open workbench" : "进入审查台"}
            </Link>
            <Link to="/app" className="btn-seal !px-4 !py-2">
              {lang === "en" ? "Try free" : "免费试用"}
              <ArrowUpRight size={13} />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-line">
          <div className="paper-grid absolute inset-0 opacity-40" />
          <div className="relative mx-auto grid max-w-[1280px] items-center gap-14 px-5 pb-16 pt-16 lg:grid-cols-[1.03fr_0.97fr] lg:gap-10 lg:px-8 lg:pb-24 lg:pt-24">
            <div className="animate-fade-up">
              <div className="flex items-center gap-3">
                <span className="h-px w-8 bg-seal" />
                <span className="font-mono text-[9px] uppercase tracking-[0.22em] text-seal">
                  Contract review / 2026
                </span>
              </div>

              <h1 className="mt-8 font-display text-[46px] font-semibold leading-[1.18] tracking-[-0.03em] sm:text-[58px] lg:text-[66px]">
                {lang === "en" ? (
                  <>
                    Every contract
                    <br />
                    deserves someone
                    <span className="relative inline-block px-1 text-seal">
                      on your side
                      <span className="absolute inset-x-0 bottom-0.5 -z-0 h-px bg-seal/50" />
                    </span>
                  </>
                ) : (
                  <>
                    让每一份合同，
                    <br />
                    都有人
                    <span className="relative inline-block px-1 text-seal">
                      替你较真
                      <span className="absolute inset-x-0 bottom-0.5 -z-0 h-px bg-seal/50" />
                    </span>
                  </>
                )}
              </h1>

              <p className="mt-7 max-w-[500px] text-[13.5px] leading-7 text-slate">
                {lang === "en"
                  ? "An AI contract risk manager for small businesses. Upload a contract and get clause-level risks, actionable redlines and negotiation notes in about 90 seconds — not just chat, but a contract you can actually sign."
                  : "面向中小企业的 AI 合同风险管家。上传合同，90 秒内拿到条款级风险清单、可落地的修订建议与谈判话术——不是替你聊两句，而是帮你把合同改到能签。"}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link to="/app" className="btn-seal !px-5 !py-3 text-[12.5px]">
                  {lang === "en" ? "Review a contract free" : "免费审查一份合同"}
                  <ArrowRight size={15} />
                </Link>
                <a href="#workbench" className="btn-ghost !px-5 !py-3 text-[12.5px]">
                  {lang === "en" ? "See how it works" : "看它怎么工作"}
                </a>
              </div>

              <div className="mt-10 grid max-w-[520px] grid-cols-2 gap-y-2 border-t border-line pt-4 sm:grid-cols-4">
                {proof.map(([value, label]) => (
                  <div key={label}>
                    <div className="font-display text-[18px] font-semibold">{value}</div>
                    <div className="mt-0.5 font-mono text-[8px] uppercase tracking-wider text-slate">
                      {lang === "en"
                        ? label
                            .replace("条审查规则", "review rules")
                            .replace("类高频风险", "risk categories")
                            .replace("单份合同初筛", "first-pass review")
                            .replace("开源协议", "open source")
                        : label}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="animate-fade-up [animation-delay:120ms]">
              <DocumentPreview />
            </div>
          </div>
        </section>

        {/* Ledger strip */}
        <section className="border-b border-line bg-paper-2">
          <div className="mx-auto grid max-w-[1280px] grid-cols-1 divide-y divide-line px-5 sm:grid-cols-3 sm:divide-x sm:divide-y-0 lg:px-8">
            {(lang === "en"
              ? [
                  ["20", "risks found", "3 critical · 8 high"],
                  ["35 / 100", "risk score", "Critical · do not sign as-is"],
                  ["19", "resolved", "V1 → V2, score +61"],
                ]
              : [
                  ["20 项", "识别风险", "3 项极高 · 8 项高"],
                  ["35 / 100", "综合评分", "极高风险 · 不建议直接签署"],
                  ["19 项", "已解决", "V1 → V2，评分提升 61 分"],
                ]
            ).map(([value, label, note]) => (
              <div key={String(label)} className="px-0 py-5 sm:px-6 sm:py-6">
                <div className="font-mono text-[8px] uppercase tracking-[0.18em] text-slate">
                  {label}
                </div>
                <div className="mt-1.5 font-display text-[27px] font-semibold tracking-tight">
                  {value}
                </div>
                <div className="mt-1 text-[10px] text-slate">{note}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Problem */}
        <section id="problem" className="border-b border-line py-20 lg:py-28">
          <div className="mx-auto max-w-[1280px] px-5 lg:px-8">
            <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
              <div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-seal">
                    01 / The problem
                  </span>
                  <span className="h-px flex-1 bg-line" />
                </div>
                <h2 className="mt-7 font-display text-[34px] font-semibold leading-[1.28] tracking-[-0.02em] sm:text-[42px]">
                  {lang === "en" ? (
                    <>
                      Contract risk
                      <br />
                      starts billing after signing.
                    </>
                  ) : (
                    <>
                      合同里的风险，
                      <br />
                      在签字后才开始计费。
                    </>
                  )}
                </h2>
                <p className="mt-6 max-w-[420px] text-[12.5px] leading-7 text-slate">
                  {lang === "en"
                    ? "Small businesses know contracts matter; they just do not have in-house counsel, and outside lawyers are slow and expensive. Business teams check price, schedule and payment — not liability, IP, data or termination."
                    : "中小企业不是不知道合同重要，而是没有专职法务、请律师又贵又慢。业务人员只能看金额、工期、付款，看不到责任、知识产权、数据与终止条款。"}
                </p>
                <div className="mt-8 border-l border-seal pl-4">
                  <div className="font-mono text-[8px] uppercase tracking-[0.18em] text-slate">
                    Team interview
                  </div>
                  <p className="mt-2 max-w-[360px] font-display text-[15px] leading-7 text-ink/75">
                    {lang === "en"
                      ? "“It’s not that we don’t want to review contracts. We have no people, no time and no budget.”"
                      : "“我们不是不想审，是没人、没时间、也没预算。”"}
                  </p>
                  <div className="mt-2 text-[10px] text-slate">
                    {lang === "en" ? "— Founder, a 30-person SaaS company" : "— 某 30 人 SaaS 公司创始人"}
                  </div>
                </div>
              </div>

              <div className="border-t border-line">
                {clauseItems.map((item) => (
                  <div
                    key={item.no}
                    className="grid gap-4 border-b border-line py-6 sm:grid-cols-[36px_1fr_140px] sm:gap-5"
                  >
                    <div className="font-mono text-[9px] text-seal">{item.no}</div>
                    <div>
                      <p className="font-display text-[16px] leading-7 text-ink/85">{item.quote}</p>
                      <p className="mt-2 text-[10.5px] leading-5 text-slate">{item.consequence}</p>
                    </div>
                    <div className="flex items-start sm:justify-end">
                      <span className="border border-line px-2 py-1 font-mono text-[8px] uppercase tracking-wider text-slate">
                        {item.label}
                      </span>
                    </div>
                  </div>
                ))}
                <div className="flex items-center justify-between py-5">
                  <span className="font-mono text-[8px] uppercase tracking-[0.16em] text-slate">
                    Cost of a bad clause
                  </span>
                  <span className="font-display text-[13px] text-seal">
                    {lang === "en" ? "Could be a year of profit" : "可能是全年利润"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Method */}
        <section id="method" className="border-b border-line bg-paper-2/50 py-20 lg:py-28">
          <div className="mx-auto max-w-[1280px] px-5 lg:px-8">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-seal">
                    02 / The method
                  </span>
                  <span className="h-px w-20 bg-line" />
                </div>
                <h2 className="mt-6 font-display text-[34px] font-semibold leading-[1.25] tracking-[-0.02em] sm:text-[42px]">
                  {lang === "en" ? (
                    <>
                      Four steps from
                      <br />
                      “can’t read it” to “can negotiate it”.
                    </>
                  ) : (
                    <>
                      四步，把一份合同
                      <br />
                      从“看不懂”变成“谈得动”。
                    </>
                  )}
                </h2>
              </div>
              <p className="max-w-[280px] text-[11.5px] leading-6 text-slate">
                {lang === "en"
                  ? "Not AI making the decision for you — a review process broken into four checkable, editable and comparable steps."
                  : "不是让 AI 替你拍板，而是把审查过程拆成可检查、可修改、可对比的四步。"}
              </p>
            </div>

            <div className="mt-12 grid border-t border-line sm:grid-cols-2 lg:grid-cols-4">
              {stepItems.map((step) => (
                <div
                  key={step.no}
                  className="border-b border-line py-6 sm:border-r sm:px-5 sm:first:pl-0 sm:last:border-r-0 lg:py-8"
                >
                  <div className="font-mono text-[9px] text-seal">{step.no}</div>
                  <h3 className="mt-4 text-[13px] font-semibold">{step.title}</h3>
                  <p className="mt-2 text-[10.5px] leading-5 text-slate">{step.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Workbench */}
        <section id="workbench" className="border-b border-line py-20 lg:py-28">
          <div className="mx-auto max-w-[1280px] px-5 lg:px-8">
            <div className="grid gap-8 lg:grid-cols-[0.7fr_1.3fr] lg:items-end">
              <div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-seal">
                    03 / The workbench
                  </span>
                  <span className="h-px w-16 bg-line" />
                </div>
                <h2 className="mt-6 font-display text-[34px] font-semibold leading-[1.25] tracking-[-0.02em] sm:text-[40px]">
                  {lang === "en" ? (
                    <>
                      One contract,
                      <br />
                      three working surfaces.
                    </>
                  ) : (
                    <>
                      一份合同，
                      <br />
                      三个工作面。
                    </>
                  )}
                </h2>
              </div>
              <p className="max-w-[560px] text-[12px] leading-7 text-slate lg:pb-2">
                {lang === "en"
                  ? "Clause index on the left, contract text in the middle, annotations and redlines on the right. Risks are attached to clauses, not floating cards. Then compare versions to confirm they were actually fixed."
                  : "左边是条款索引，中间是合同原文，右边是批注与修订。风险不是一张张卡片，而是贴在条款旁边的意见；改完直接对比版本，确认它真的被解决。"}
              </p>
            </div>

            <div className="mt-10">
              <WorkbenchPreview />
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
              <div className="font-mono text-[8px] uppercase tracking-[0.16em] text-slate">
                Document / annotation / redline
              </div>
              <Link
                to="/app/contracts/1"
                className="inline-flex items-center gap-1.5 text-[10.5px] font-medium text-ink hover:text-seal"
              >
                {lang === "en" ? "Open the real workbench" : "打开真实审阅台"}
                <ArrowUpRight size={12} />
              </Link>
            </div>
          </div>
        </section>

        {/* Not a chatbot */}
        <section className="border-b border-line py-20 lg:py-24">
          <div className="mx-auto max-w-[1280px] px-5 lg:px-8">
            <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
              <div>
                <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-seal">
                  04 / Not a chatbot
                </div>
                <h2 className="mt-6 font-display text-[32px] font-semibold leading-[1.3] tracking-[-0.02em] sm:text-[38px]">
                  {lang === "en" ? (
                    <>
                      Not a contract chatbot.
                      <br />
                      A tool that delivers a review.
                    </>
                  ) : (
                    <>
                      不是合同聊天机器人，
                      <br />
                      是能交付审查结果的工具。
                    </>
                  )}
                </h2>
                <p className="mt-5 max-w-[400px] text-[11.5px] leading-6 text-slate">
                  {lang === "en"
                    ? "General LLMs can chat about a contract, but cannot give clause coordinates, rule basis, redlines and fallback positions. ContractGuard turns review into an explainable, executable, verifiable pipeline."
                    : "通用大模型能聊合同，但给不了条款坐标、规则依据、修订文本和谈判底线。契约盾把“审查”做成一条可解释、可执行、可验证的流水线。"}
                </p>
              </div>

              <div className="border-t border-line">
                <div className="grid grid-cols-[1.5fr_0.7fr_0.7fr] border-b border-line py-2.5 font-mono text-[8px] uppercase tracking-wider text-slate">
                  <span>Capability</span>
                  <span className="text-center">LLM chat</span>
                  <span className="text-center text-seal">ContractGuard</span>
                </div>
                {compareItems.map(([label, generic, ours]) => (
                  <div
                    key={label as string}
                    className="grid grid-cols-[1.5fr_0.7fr_0.7fr] items-center border-b border-line/70 py-3 text-[11px]"
                  >
                    <span className="text-ink/80">{label as string}</span>
                    <span className="flex justify-center">
                      {generic ? (
                        <Check size={13} className="text-moss" />
                      ) : (
                        <Minus size={13} className="text-slate/30" />
                      )}
                    </span>
                    <span className="flex justify-center">
                      {ours ? (
                        <Check size={13} className="text-seal" />
                      ) : (
                        <X size={13} className="text-slate/30" />
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Cloud */}
        <section id="cloud" className="bg-ink py-20 text-paper lg:py-28">
          <div className="mx-auto max-w-[1280px] px-5 lg:px-8">
            <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
              <div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-seal">
                    05 / Infrastructure
                  </span>
                  <span className="h-px w-16 bg-paper/20" />
                </div>
                <h2 className="mt-6 font-display text-[34px] font-semibold leading-[1.25] tracking-[-0.02em] sm:text-[42px]">
                  {lang === "en" ? (
                    <>
                      AI contract infrastructure
                      <br />
                      built on Huawei Cloud.
                    </>
                  ) : (
                    <>
                      长在华为云上的
                      <br />
                      AI 合同基础设施。
                    </>
                  )}
                </h2>
                <p className="mt-6 max-w-[380px] text-[11.5px] leading-6 text-paper/50">
                  {lang === "en"
                    ? "From model to data, storage, deployment and engineering workflow, each service has a clear role. Demo locally offline; scale on cloud with the same code."
                    : "从模型到数据、存储、部署、研发流程，每个产品都有明确职责。本地可以离线演示，云上可以按同一套代码扩容。"}
                </p>
                <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 font-mono text-[8px] uppercase tracking-wider text-paper/40">
                  <span>MaaS</span>
                  <span>RDS</span>
                  <span>Redis</span>
                  <span>OBS</span>
                  <span>CCE</span>
                  <span>CodeArts</span>
                </div>
              </div>

              <div className="border-t border-paper/15">
                <div className="grid grid-cols-[110px_1fr_80px] border-b border-paper/15 py-2.5 font-mono text-[8px] uppercase tracking-wider text-paper/35 sm:grid-cols-[130px_1fr_90px]">
                  <span>{lang === "en" ? "Product" : "产品"}</span>
                  <span>{lang === "en" ? "Responsibility" : "职责"}</span>
                  <span className="text-right">{lang === "en" ? "Layer" : "层级"}</span>
                </div>
                {cloudItems.map(([product, desc, layer]) => (
                  <div
                    key={product}
                    className="grid grid-cols-[110px_1fr_80px] items-center border-b border-paper/10 py-3.5 sm:grid-cols-[130px_1fr_90px]"
                  >
                    <span className="font-mono text-[9px] text-seal">{product}</span>
                    <span className="pr-3 text-[10px] leading-5 text-paper/60">{desc}</span>
                    <span className="text-right font-mono text-[8px] uppercase tracking-wider text-paper/35">
                      {layer}
                    </span>
                  </div>
                ))}
                <div className="flex items-center justify-between py-4 font-mono text-[8px] uppercase tracking-wider text-paper/35">
                  <span>Local: SQLite + memory + Mock</span>
                  <span>Cloud: RDS + Redis + MaaS</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="border-b border-line py-20 lg:py-24">
          <div className="mx-auto flex max-w-[1280px] flex-col justify-between gap-8 px-5 lg:flex-row lg:items-end lg:px-8">
            <div>
              <Quote size={20} className="text-seal/60" />
              <h2 className="mt-5 font-display text-[36px] font-semibold leading-[1.22] tracking-[-0.03em] sm:text-[52px]">
                {lang === "en" ? (
                  <>
                    Let ContractGuard
                    <br />
                    read your next contract first.
                  </>
                ) : (
                  <>
                    把下一份合同，
                    <br />
                    交给契约盾先看一眼。
                  </>
                )}
              </h2>
              <p className="mt-4 text-[11.5px] text-slate">
                {lang === "en"
                  ? "No sign-up needed. Open the demo and experience the full review flow."
                  : "无需注册，进入演示环境即可体验完整审查流程。"}
              </p>
            </div>
            <Link to="/app" className="btn-primary shrink-0 !px-6 !py-3.5 text-[12.5px]">
              {lang === "en" ? "Open workbench" : "进入审查台"}
              <ArrowRight size={15} />
            </Link>
          </div>
        </section>
      </main>

      <footer className="py-8">
        <div className="mx-auto flex max-w-[1280px] flex-col justify-between gap-4 px-5 text-[10px] text-slate sm:flex-row sm:items-center lg:px-8">
          <div className="flex items-center gap-4">
            <Logo compact />
            <span>
              {lang === "en"
                ? "ContractGuard · 11th Huawei ICT Competition entry"
                : "契约盾 ContractGuard · 第十一届华为 ICT 大赛参赛作品"}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-mono text-[8px] uppercase tracking-wider">
            <span>Apache-2.0</span>
            <span className="text-seal">
              {lang === "en" ? "Not formal legal advice" : "不构成正式法律意见"}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
