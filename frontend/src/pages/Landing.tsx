import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  Cloud,
  FileSearch,
  GitCompareArrows,
  MessageSquareText,
  Quote,
  ScanLine,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { Logo } from "../components/Logo";
import { SeverityBadge } from "../components/Badges";

const stats = [
  { value: "3–8k", label: "元 / 份", text: "外部律师单份合同审查费用量级" },
  { value: "3–7", label: "天", text: "传统人工审查的平均周转时间" },
  { value: "大多数", label: "中小企业", text: "没有专职法务，合同靠业务人员把关" },
];

const steps = [
  {
    title: "上传合同",
    text: "PDF / DOCX 拖进来，系统自动识别条款结构、签约主体与合同类型。",
    icon: FileSearch,
  },
  {
    title: "双引擎审查",
    text: "22 条规则负责确定性风险，法律大模型负责语义、上下文与例外情况。",
    icon: ScanLine,
  },
  {
    title: "拿到可执行建议",
    text: "每项风险都有原文依据、修订文本、谈判话术和让步底线，不只是一句“有风险”。",
    icon: MessageSquareText,
  },
  {
    title: "改完再比一次",
    text: "上传修订版，自动对比风险项与评分变化，确认哪些已解决、哪些还在。",
    icon: GitCompareArrows,
  },
];

const features = [
  {
    title: "规则 + 大模型双引擎",
    text: "规则引擎保证召回与可解释，大模型补足语义与上下文，避免“黑盒一句话”。",
    icon: ShieldCheck,
  },
  {
    title: "每一项风险都有原文坐标",
    text: "点击风险项，右侧原文自动定位并高亮，谈判时可以直接指给对方看。",
    icon: FileSearch,
  },
  {
    title: "从“发现问题”到“谈成合同”",
    text: "提供修订条款、谈判话术和 fallback 底线，初级业务也能完成专业沟通。",
    icon: MessageSquareText,
  },
  {
    title: "企业专属审查 Playbook",
    text: "风险偏好、付款账期、责任上限、禁用条款均可配置，越用越像你公司的法务。",
    icon: SlidersHorizontal,
  },
  {
    title: "版本对比与审查留痕",
    text: "V1 到 V2 的风险变化一目了然，审查记录、模型来源、耗时全部可追溯。",
    icon: GitCompareArrows,
  },
  {
    title: "华为云原生部署",
    text: "MaaS 提供模型能力，RDS / Redis / OBS / CCE 承载数据与部署，一键上云。",
    icon: Cloud,
  },
];

const comparison = [
  ["条款级定位与原文依据", false, true],
  ["确定性规则 + 语义复核", false, true],
  ["修订文本 / 谈判话术 / 底线", false, true],
  ["企业专属风险偏好", false, true],
  ["版本对比与审查留痕", false, true],
  ["可私有化 / 开源审计", false, true],
];

export function Landing() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-paper">
      <header className="fixed inset-x-0 top-0 z-50 border-b border-ink/[0.06] bg-paper/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 lg:px-8">
          <Link to="/">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-7 text-[12px] font-medium text-slate md:flex">
            <a href="#problem" className="transition hover:text-ink">
              为什么做
            </a>
            <a href="#how" className="transition hover:text-ink">
              如何工作
            </a>
            <a href="#features" className="transition hover:text-ink">
              产品能力
            </a>
            <a href="#cloud" className="transition hover:text-ink">
              华为云底座
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <Link
              to="/app"
              className="btn-ghost !hidden whitespace-nowrap sm:!inline-flex"
            >
              进入工作台
            </Link>
            <Link
              to="/app"
              className="btn-primary whitespace-nowrap !px-4 !py-2 text-[12px]"
            >
              免费试用
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden pb-20 pt-32 lg:pb-28 lg:pt-40">
          <div className="paper-grid absolute inset-0 opacity-60" />
          <div className="absolute -right-40 top-8 h-[520px] w-[520px] rounded-full bg-gold/[0.10] blur-3xl" />
          <div className="absolute -left-40 bottom-0 h-[360px] w-[360px] rounded-full bg-moss/[0.06] blur-3xl" />

          <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8 lg:px-8">
            <div className="animate-fade-up">
              <div className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/[0.08] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8A6A2F]">
                <Sparkles size={11} />
                Huawei ICT Competition · AI Innovation
              </div>

              <h1 className="mt-7 font-display text-[42px] font-semibold leading-[1.16] tracking-tight sm:text-[54px] lg:text-[62px]">
                让每一份合同，
                <br />
                都有人
                <span className="relative inline-block">
                  <span className="relative z-10">替你较真</span>
                  <span className="absolute inset-x-0 bottom-1.5 z-0 h-3 -rotate-1 bg-gold/40" />
                </span>
                。
              </h1>

              <p className="mt-6 max-w-xl text-[15px] leading-8 text-slate">
                契约盾是面向中小企业的 AI 合同风险管家。上传合同，90 秒获得条款级风险清单、
                可落地的修订建议与谈判话术——不是替你聊两句，而是帮你把合同改到能签。
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  to="/app"
                  className="btn-gold whitespace-nowrap !px-6 !py-3 text-[13px]"
                >
                  免费审查一份合同
                  <ArrowRight size={16} />
                </Link>
                <a
                  href="#how"
                  className="btn-ghost whitespace-nowrap !px-5 !py-3 text-[13px]"
                >
                  看看它怎么工作
                </a>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] text-slate">
                <span className="inline-flex items-center gap-1.5">
                  <Check size={13} className="text-moss" />
                  无需安装，浏览器即用
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check size={13} className="text-moss" />
                  Apache 2.0 开源
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check size={13} className="text-moss" />
                  华为云 MaaS 驱动
                </span>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-[470px] animate-fade-up lg:mx-0">
              <div className="relative rounded-[26px] border border-ink/10 bg-white/80 p-2 shadow-lift backdrop-blur">
                <div className="-rotate-[1.5deg] rounded-[20px] border border-ink/[0.07] bg-white px-5 py-5">
                  <div className="flex items-start justify-between border-b border-ink/[0.07] pb-4">
                    <div>
                      <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate">
                        Contract Review
                      </div>
                      <div className="mt-1 text-[14px] font-semibold">
                        恒泰商业集团 SaaS 服务采购合同
                      </div>
                      <div className="mt-0.5 text-[10px] text-slate">V1 · 相对方版本 · 20 条</div>
                    </div>
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink">
                      <ShieldCheck size={15} className="text-gold" />
                    </div>
                  </div>

                  <div className="mt-4 flex items-center gap-4">
                    <div className="relative flex h-[92px] w-[92px] items-center justify-center">
                      <svg viewBox="0 0 96 96" className="h-full w-full -rotate-90">
                        <circle cx="48" cy="48" r="40" fill="none" stroke="#eee9de" strokeWidth="8" />
                        <circle
                          cx="48"
                          cy="48"
                          r="40"
                          fill="none"
                          stroke="#B6472F"
                          strokeWidth="8"
                          strokeLinecap="round"
                          strokeDasharray={2 * Math.PI * 40}
                          strokeDashoffset={2 * Math.PI * 40 * 0.65}
                        />
                      </svg>
                      <div className="absolute text-center">
                        <div className="font-display text-[26px] font-semibold leading-none text-rust">
                          35
                        </div>
                        <div className="mt-0.5 text-[8px] text-slate">/ 100</div>
                      </div>
                    </div>
                    <div className="flex-1">
                      <div className="text-[12px] font-semibold text-rust">极高风险 · 不建议直接签署</div>
                      <p className="mt-1.5 text-[10px] leading-[1.7] text-slate">
                        识别 20 项风险，其中 3 项极高、8 项高。核心风险集中在责任上限、单方解除、
                        知识产权归属与 120 天账期。
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2">
                    {[
                      ["critical", "责任范围无上限 / 无限连带责任", "第11条"],
                      ["critical", "全文缺少赔偿责任上限", "第11条"],
                      ["critical", "甲方单方随时解除权", "第6条"],
                      ["high", "付款周期过长（120 天）", "第4条"],
                    ].map(([severity, title, clause]) => (
                      <div
                        key={title}
                        className="flex items-center gap-2 rounded-lg border border-ink/[0.06] bg-paper/45 px-2.5 py-2"
                      >
                        <SeverityBadge severity={severity as "critical" | "high"} />
                        <span className="min-w-0 flex-1 truncate text-[10px] font-medium">
                          {title}
                        </span>
                        <span className="text-[9px] text-slate">{clause}</span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-ink/[0.07] pt-3 text-[9px] text-slate">
                    <span>规则引擎 22 条 · 大模型语义复核</span>
                    <span className="font-medium text-moss">Mock 推理 · 21ms</span>
                  </div>
                </div>
              </div>

              <div className="absolute -left-6 -bottom-8 hidden w-[210px] rotate-[2deg] rounded-2xl border border-ink/10 bg-white p-4 shadow-lift sm:block animate-float">
                <div className="flex items-center gap-2 text-[10px] font-semibold text-[#8A6A2F]">
                  <Sparkles size={11} />
                  AI 修订建议
                </div>
                <p className="mt-2 text-[10px] leading-[1.75] text-slate">
                  乙方累计赔偿责任不超过已支付合同价款的
                  <span className="font-semibold text-ink"> 100%</span>，并排除间接损失。
                </p>
                <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-moss/10 px-2 py-0.5 text-[8px] font-medium text-moss">
                  <Check size={9} />
                  可直接替换
                </div>
              </div>

              <div className="absolute -right-4 top-10 hidden w-[170px] rotate-[3deg] rounded-2xl border border-gold/25 bg-[#FFFBF2] p-3.5 shadow-lift sm:block animate-float [animation-delay:1.2s]">
                <div className="text-[9px] font-semibold uppercase tracking-wider text-[#8A6A2F]">
                  谈判底线
                </div>
                <p className="mt-1.5 text-[10px] leading-[1.7] text-ink/70">
                  若对方坚持无限责任，至少争取合同价款 2 倍上限，并排除第三方索赔。
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="problem" className="bg-ink py-16 text-paper lg:py-20">
          <div className="mx-auto max-w-6xl px-5 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-end">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.24em] text-gold">
                  The Hidden Cost
                </div>
                <h2 className="mt-3 font-display text-[30px] font-semibold leading-[1.35] sm:text-[34px]">
                  合同里的风险，
                  <br />
                  往往在签字后才开始计费。
                </h2>
              </div>
              <p className="max-w-xl text-[13px] leading-7 text-paper/55">
                ＂甲方有权随时解除＂、＂承担一切损失＂、＂知识产权归甲方所有＂——
                这些条款在签约时看起来只是几行字，却可能在一次交付延期、一次数据事件后，
                变成几十万甚至上百万的赔付。中小企业不是不知道重要，而是没有足够的人、时间和预算，
                把每一份合同都逐条较真。
              </p>
            </div>

            <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-paper/10 bg-paper/10 sm:grid-cols-3">
              {stats.map((item) => (
                <div key={item.text} className="bg-ink px-6 py-7">
                  <div className="flex items-baseline gap-2">
                    <span className="font-display text-[38px] font-semibold text-gold">
                      {item.value}
                    </span>
                    <span className="text-[12px] text-paper/45">{item.label}</span>
                  </div>
                  <p className="mt-2 text-[11px] leading-5 text-paper/45">{item.text}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[9px] text-paper/25">
              * 费用与周期为团队访谈及公开资料整理的量级参考，不同地区、不同复杂度的合同差异较大。
            </p>
          </div>
        </section>

        <section id="how" className="py-20 lg:py-28">
          <div className="mx-auto max-w-6xl px-5 lg:px-8">
            <div className="max-w-2xl">
              <div className="eyebrow">How it works</div>
              <h2 className="mt-3 font-display text-[32px] font-semibold leading-tight sm:text-[40px]">
                四步，把一份合同
                <br />
                从“看不懂”变成“谈得动”。
              </h2>
            </div>

            <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {steps.map((step, index) => (
                <div
                  key={step.title}
                  className="group relative rounded-2xl border border-ink/[0.08] bg-white/55 p-5 transition hover:-translate-y-1 hover:border-gold/30 hover:bg-white/80"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink text-gold">
                      <step.icon size={18} />
                    </div>
                    <span className="font-display text-[28px] font-semibold text-ink/[0.08]">
                      0{index + 1}
                    </span>
                  </div>
                  <h3 className="mt-5 text-[14px] font-semibold">{step.title}</h3>
                  <p className="mt-2 text-[11.5px] leading-6 text-slate">{step.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="features" className="border-y border-ink/[0.07] bg-paper-deep/40 py-20 lg:py-28">
          <div className="mx-auto max-w-6xl px-5 lg:px-8">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div className="max-w-2xl">
                <div className="eyebrow">Built for real negotiations</div>
                <h2 className="mt-3 font-display text-[32px] font-semibold leading-tight sm:text-[40px]">
                  不是“合同聊天机器人”，
                  <br />
                  是能交付审查结果的工具。
                </h2>
              </div>
              <div className="flex items-center gap-2 rounded-full border border-ink/10 bg-white/60 px-4 py-2 text-[11px] text-slate">
                <span className="h-1.5 w-1.5 rounded-full bg-moss" />
                示例合同实测：20 项风险 → 1 项
              </div>
            </div>

            <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => (
                <div
                  key={feature.title}
                  className="card group p-6 transition hover:-translate-y-1 hover:shadow-lift"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold/12 text-[#8A6A2F] transition group-hover:bg-gold/20">
                    <feature.icon size={18} />
                  </div>
                  <h3 className="mt-5 text-[14px] font-semibold">{feature.title}</h3>
                  <p className="mt-2 text-[11.5px] leading-6 text-slate">{feature.text}</p>
                </div>
              ))}
            </div>

            <div className="mt-12 overflow-hidden rounded-2xl border border-ink/[0.08] bg-white/60">
              <div className="grid grid-cols-[1.4fr_0.8fr_0.8fr] border-b border-ink/[0.08] px-5 py-3 text-[10px] font-semibold uppercase tracking-wider text-slate sm:px-7">
                <span>能力对比</span>
                <span className="text-center">通用大模型对话</span>
                <span className="text-center text-[#8A6A2F]">契约盾</span>
              </div>
              {comparison.map(([label, generic, ours]) => (
                <div
                  key={label as string}
                  className="grid grid-cols-[1.4fr_0.8fr_0.8fr] items-center border-b border-ink/[0.05] px-5 py-3 text-[11.5px] last:border-0 sm:px-7"
                >
                  <span>{label as string}</span>
                  <span className="text-center">
                    {generic ? (
                      <Check size={14} className="mx-auto text-moss" />
                    ) : (
                      <X size={14} className="mx-auto text-ink/20" />
                    )}
                  </span>
                  <span className="text-center">
                    {ours ? (
                      <Check size={14} className="mx-auto text-[#8A6A2F]" />
                    ) : (
                      <X size={14} className="mx-auto text-ink/20" />
                    )}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="cloud" className="py-20 lg:py-28">
          <div className="mx-auto max-w-6xl px-5 lg:px-8">
            <div className="grid items-center gap-10 lg:grid-cols-2">
              <div>
                <div className="eyebrow">Huawei Cloud Native</div>
                <h2 className="mt-3 font-display text-[32px] font-semibold leading-tight sm:text-[40px]">
                  长在华为云上的
                  <br />
                  AI 合同基础设施。
                </h2>
                <p className="mt-5 max-w-xl text-[13px] leading-7 text-slate">
                  从模型能力到数据存储、缓存、对象存储与容器部署，契约盾完整使用华为云产品栈，
                  并沉淀了可复用的 CodeArts 智能体 Skills：一句话完成 RDS / Redis 开通、
                  应用构建与上线。
                </p>

                <div className="mt-7 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {["MaaS 大模型", "RDS PostgreSQL", "Redis", "OBS", "CCE / ECS", "CodeArts"].map(
                    (item) => (
                      <div
                        key={item}
                        className="flex items-center gap-2 rounded-xl border border-ink/10 bg-white/60 px-3 py-2.5 text-[11px] font-medium"
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-rust" />
                        {item}
                      </div>
                    ),
                  )}
                </div>
              </div>

              <div className="relative rounded-3xl border border-ink/10 bg-ink p-6 text-paper shadow-lift sm:p-8">
                <div className="flex items-center justify-between">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">
                    Architecture
                  </div>
                  <Cloud size={18} className="text-paper/30" />
                </div>
                <div className="mt-6 space-y-2.5">
                  {[
                    ["01", "接入层", "React SPA · Nginx · HTTPS", "CCE / ECS"],
                    ["02", "应用层", "FastAPI · 规则引擎 · 审查编排", "CCE"],
                    ["03", "智能层", "华为云 MaaS · 结构化输出 · 失败回退", "MaaS"],
                    ["04", "数据层", "RDS PostgreSQL · Redis · OBS", "RDS / Redis / OBS"],
                  ].map(([no, title, desc, tag]) => (
                    <div
                      key={no}
                      className="flex items-center gap-3 rounded-xl border border-paper/10 bg-paper/[0.04] px-3.5 py-3"
                    >
                      <span className="font-display text-[11px] text-gold">{no}</span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[11.5px] font-medium">{title}</div>
                        <div className="mt-0.5 truncate text-[9.5px] text-paper/40">{desc}</div>
                      </div>
                      <span className="shrink-0 rounded-full bg-paper/[0.06] px-2 py-0.5 text-[8.5px] text-paper/45">
                        {tag}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-5 flex items-center gap-2 text-[9px] text-paper/30">
                  <Check size={11} className="text-moss" />
                  支持 Docker Compose 一键本地启动，也支持 CCE 生产部署
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="px-5 pb-20 lg:px-8">
          <div className="mx-auto max-w-6xl overflow-hidden rounded-3xl bg-gold px-6 py-12 text-ink sm:px-12 lg:py-16">
            <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <Quote size={26} className="text-ink/30" />
                <h2 className="mt-4 font-display text-[30px] font-semibold leading-tight sm:text-[38px]">
                  把下一份合同，
                  <br />
                  交给契约盾先看一眼。
                </h2>
                <p className="mt-3 text-[12px] leading-6 text-ink/60">
                  无需注册，进入演示环境即可体验完整审查流程。
                </p>
              </div>
              <Link
                to="/app"
                className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 text-[13px] font-medium text-paper transition hover:bg-ink-soft"
              >
                进入演示工作台
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-ink/[0.08] py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-5 text-[11px] text-slate sm:flex-row sm:items-center lg:px-8">
          <div className="flex items-center gap-5">
            <Logo compact />
            <span>契约盾 ContractGuard · 第十一届华为 ICT 大赛参赛作品</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <span className="rounded-full border border-ink/10 px-2.5 py-1 text-[9px]">
              Apache License 2.0
            </span>
            <span className="text-[10px] text-slate/70">
              本产品输出不构成正式法律意见
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
