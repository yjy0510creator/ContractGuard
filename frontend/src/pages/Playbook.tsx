import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { Check, ChevronDown, Loader2, Plus, Save, Trash2 } from "lucide-react";
import { api } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { severityLabels } from "../lib/format";
import type { Playbook, PlaybookConfig, Rule, Severity } from "../lib/types";

const appetites = [
  {
    key: "conservative" as const,
    index: "01",
    title: "保守",
    enTitle: "Conservative",
    text: "宁可错杀，不可放过。适合高价值、强监管、涉外项目。",
    enText: "Catch every issue. Best for high-value, regulated or cross-border deals.",
    effect: "风险扣分 +18%",
    enEffect: "risk penalty +18%",
  },
  {
    key: "balanced" as const,
    index: "02",
    title: "均衡",
    enTitle: "Balanced",
    text: "风险与效率并重。适合大多数销售、采购与服务合同。",
    enText: "Balance risk and speed. Best for most sales, purchase and service contracts.",
    effect: "标准评分",
    enEffect: "standard scoring",
  },
  {
    key: "aggressive" as const,
    index: "03",
    title: "进取",
    enTitle: "Aggressive",
    text: "优先成单，快速放行。适合标准化、低金额、可替换的合同。",
    enText: "Prioritize closing. Best for standardized, low-value, replaceable contracts.",
    effect: "风险扣分 -15%",
    enEffect: "risk penalty -15%",
  },
];

export function PlaybookPage() {
  const { lang } = useI18n();
  const [playbook, setPlaybook] = useState<Playbook | null>(null);
  const [rules, setRules] = useState<Rule[]>([]);
  const [config, setConfig] = useState<PlaybookConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const [showBlocked, setShowBlocked] = useState(false);
  const [newRule, setNewRule] = useState<{
    name: string;
    description: string;
    pattern: string;
    severity: Severity;
  }>({
    name: "",
    description: "",
    pattern: "",
    severity: "medium",
  });

  useEffect(() => {
    setLoading(true);
    Promise.all([api.playbook(), api.rules(lang)])
      .then(([item, ruleList]) => {
        setPlaybook(item);
        setConfig(item.config);
        setRules(ruleList);
      })
      .finally(() => setLoading(false));
  }, [lang]);

  const blocked = useMemo(() => new Set(config?.blocked_clauses ?? []), [config]);
  const customRules = config?.custom_rules ?? [];

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2200);
  };

  const patch = (partial: Partial<PlaybookConfig>) => {
    setConfig((current) => (current ? { ...current, ...partial } : current));
  };

  const toggleBlocked = (ruleId: string) => {
    const next = new Set(blocked);
    if (next.has(ruleId)) next.delete(ruleId);
    else next.add(ruleId);
    patch({ blocked_clauses: Array.from(next) });
  };

  const save = async () => {
    if (!config || saving) return;
    setSaving(true);
    try {
      const updated = await api.updatePlaybook({
        name: playbook?.name,
        risk_appetite: config.risk_appetite,
        config,
      });
      setPlaybook(updated);
      setConfig(updated.config);
      showToast(lang === "en" ? "Playbook saved; it will apply to new reviews." : "审查策略已保存，将应用于新审查的合同");
    } catch (error) {
      showToast(error instanceof Error ? error.message : lang === "en" ? "Save failed" : "保存失败");
    } finally {
      setSaving(false);
    }
  };

  if (loading || !config) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-48 animate-pulse bg-ink/[0.06]" />
        <div className="h-64 animate-pulse border border-line bg-ink/[0.025]" />
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="rule-label">Review playbook / {playbook?.name ?? "Default"}</div>
          <h1 className="mt-2 font-display text-[32px] font-semibold tracking-[-0.03em] sm:text-[38px]">
            {lang === "en" ? "Review playbook" : "审查策略"}
          </h1>
          <p className="mt-1.5 text-[11.5px] text-slate">
            {lang === "en"
              ? "Turn risk appetite, payment limits and blocked clauses into an executable review standard."
              : "把公司的风险偏好、付款底线和禁用条款，变成一套可执行的审查标准。"}
          </p>
        </div>
        <button onClick={save} disabled={saving} className="btn-seal">
          {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
          {lang === "en" ? "Save playbook" : "保存策略"}
        </button>
      </div>

      <div className="grid gap-8 xl:grid-cols-[1fr_320px]">
        <div className="space-y-8">
          {/* Appetite */}
          <section>
            <div className="flex items-center gap-3">
              <span className="rule-label">01 / Risk appetite</span>
              <span className="h-px flex-1 bg-line" />
            </div>
            <div className="mt-3 grid border border-line md:grid-cols-3">
              {appetites.map((item, index) => {
                const active = config.risk_appetite === item.key;
                return (
                  <button
                    key={item.key}
                    onClick={() => patch({ risk_appetite: item.key })}
                    className={clsx(
                      "relative p-4 text-left transition",
                      index > 0 && "border-t border-line md:border-l md:border-t-0",
                      active ? "bg-paper-3" : "hover:bg-paper/60",
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className={clsx("font-mono text-[8px]", active ? "text-seal" : "text-slate/50")}>
                        {item.index}
                      </span>
                      {active && <span className="h-1.5 w-1.5 bg-seal" />}
                    </div>
                    <div className="mt-3 flex items-baseline gap-2">
                      <span className="font-display text-[18px] font-semibold">
                        {lang === "en" ? item.enTitle : item.title}
                      </span>
                      <span className="font-mono text-[7.5px] uppercase tracking-wider text-slate">
                        {lang === "en" ? item.enEffect : item.effect}
                      </span>
                    </div>
                    <p className="mt-2 text-[9.5px] leading-5 text-slate">
                      {lang === "en" ? item.enText : item.text}
                    </p>
                    {active && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-seal" />}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Parameters */}
          <section>
            <div className="flex items-center gap-3">
              <span className="rule-label">02 / Thresholds</span>
              <span className="h-px flex-1 bg-line" />
            </div>
            <div className="mt-3 border border-line">
              <div className="grid gap-4 border-b border-line p-4 sm:grid-cols-[1fr_180px] sm:items-center">
                <div>
                  <div className="text-[11px] font-medium">
                    {lang === "en" ? "Liability cap" : "赔偿责任上限"}
                  </div>
                  <div className="mt-1 text-[9.5px] text-slate">
                    {lang === "en"
                      ? "Contracts below this multiple are flagged as under-protected."
                      : "低于该倍数的合同，会被标记为保障不足。"}
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between font-mono text-[8px] text-slate">
                    <span>0.5×</span>
                    <span className="text-seal">{config.liability_cap_multiple.toFixed(1)}×</span>
                    <span>3.0×</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={3}
                    step={0.5}
                    value={config.liability_cap_multiple}
                    onChange={(event) => patch({ liability_cap_multiple: Number(event.target.value) })}
                    className="mt-2 w-full accent-[#C53B2C]"
                  />
                </div>
              </div>

              <div className="grid gap-4 border-b border-line p-4 sm:grid-cols-[1fr_180px] sm:items-center">
                <div>
                  <div className="text-[11px] font-medium">
                    {lang === "en" ? "Maximum payment period" : "最长可接受付款账期"}
                  </div>
                  <div className="mt-1 text-[9.5px] text-slate">
                    {lang === "en"
                      ? "Payment terms beyond this period are escalated to high risk."
                      : "超过该账期的付款条款，会被升级为高风险。"}
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between font-mono text-[8px] text-slate">
                    <span>30d</span>
                    <span className="text-seal">{config.max_payment_days}d</span>
                    <span>120d</span>
                  </div>
                  <input
                    type="range"
                    min={30}
                    max={120}
                    step={15}
                    value={config.max_payment_days}
                    onChange={(event) => patch({ max_payment_days: Number(event.target.value) })}
                    className="mt-2 w-full accent-[#C53B2C]"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2">
                {[
                  {
                    key: "require_mutual_termination" as const,
                    title: lang === "en" ? "Require mutual termination" : "要求对等解除权",
                    text:
                      lang === "en"
                        ? "If the client terminates without cause, it must pay for work performed."
                        : "甲方无理由解除时，应结算已完成工作量并支付补偿。",
                  },
                  {
                    key: "require_ip_ownership" as const,
                    title: lang === "en" ? "Retain background IP" : "保留背景知识产权",
                    text:
                      lang === "en"
                        ? "Assign custom deliverables only; retain reusable components and background technology."
                        : "只转让定制成果，保留通用组件与背景技术。",
                  },
                ].map((item, index) => (
                  <button
                    key={item.key}
                    onClick={() => patch({ [item.key]: !config[item.key] })}
                    className={clsx(
                      "flex items-start gap-3 p-4 text-left transition hover:bg-paper/60",
                      index > 0 && "border-t border-line sm:border-l sm:border-t-0",
                    )}
                  >
                    <span
                      className={clsx(
                        "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center border transition",
                        config[item.key] ? "border-moss bg-moss text-white" : "border-line bg-paper-3",
                      )}
                    >
                      {config[item.key] && <Check size={9} />}
                    </span>
                    <span>
                      <span className="block text-[10.5px] font-medium">{item.title}</span>
                      <span className="mt-0.5 block text-[9px] leading-4 text-slate">{item.text}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Jurisdiction */}
          <section className="grid gap-4 border border-line p-4 sm:grid-cols-[1fr_260px] sm:items-center">
            <div>
              <div className="text-[11px] font-medium">
                {lang === "en" ? "Preferred jurisdiction" : "首选争议管辖地"}
              </div>
              <div className="mt-1 text-[9.5px] text-slate">
                {lang === "en"
                  ? "Clauses outside the preference are flagged as medium risk."
                  : "与偏好不一致的管辖条款，会被标记为中等风险。"}
              </div>
            </div>
            <select
              value={config.preferred_jurisdiction}
              onChange={(event) => patch({ preferred_jurisdiction: event.target.value })}
              className="select"
            >
              {[
                ["乙方所在地", "Supplier's domicile"],
                ["被告所在地", "Defendant's domicile"],
                ["合同签订地", "Place of signing"],
                ["上海仲裁委员会", "Shanghai Arbitration Commission"],
                ["深圳国际仲裁院", "Shenzhen Court of International Arbitration"],
              ].map(([value, enLabel]) => (
                <option key={value} value={value}>
                  {lang === "en" ? enLabel : value}
                </option>
              ))}
            </select>
          </section>

          {/* Blocked rules */}
          <section>
            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-1 items-center gap-3">
                <span className="rule-label">03 / Disabled rules</span>
                <span className="h-px flex-1 bg-line" />
              </div>
              <button
                onClick={() => setShowBlocked((value) => !value)}
                className="inline-flex items-center gap-1 font-mono text-[8px] uppercase tracking-wider text-slate hover:text-ink"
              >
                {lang === "en" ? `Manage ${blocked.size}` : `管理 ${blocked.size}`}
                <ChevronDown size={10} className={clsx("transition", showBlocked && "rotate-180")} />
              </button>
            </div>

            {showBlocked && (
              <div className="mt-3 grid border border-line sm:grid-cols-2">
                {rules.map((rule, index) => (
                  <button
                    key={rule.id}
                    onClick={() => toggleBlocked(rule.id)}
                    className={clsx(
                      "flex items-start gap-2 px-3 py-2.5 text-left transition hover:bg-paper/60",
                      index > 0 && "border-t border-line",
                      index % 2 === 1 && "sm:border-l",
                    )}
                  >
                    <span
                      className={clsx(
                        "mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center border",
                        blocked.has(rule.id)
                          ? "border-seal bg-seal text-white"
                          : "border-line bg-paper-3",
                      )}
                    >
                      {blocked.has(rule.id) && <Check size={8} />}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[9.5px] font-medium">{rule.title}</span>
                      <span className="font-mono text-[7.5px] text-slate">{rule.id} · {rule.category}</span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Custom rules */}
          <section>
            <div className="flex items-center gap-3">
              <span className="rule-label">04 / Custom rules</span>
              <span className="h-px flex-1 bg-line" />
            </div>

            <div className="mt-3 border border-line">
              {customRules.map((rule, index) => (
                <div
                  key={`${rule.name}-${index}`}
                  className="flex items-center gap-3 border-b border-line/70 px-3 py-3 last:border-b-0"
                >
                  <span className="border border-ochre px-1.5 py-0.5 font-mono text-[7.5px] uppercase tracking-wider text-ochre">
                    {lang === "en" ? rule.severity : severityLabels[rule.severity]}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-medium">{rule.name}</div>
                    <div className="truncate text-[9px] text-slate">{rule.description}</div>
                    <div className="mt-0.5 truncate font-mono text-[7.5px] text-seal/80">
                      pattern: {rule.pattern || (lang === "en" ? "not set" : "未配置")}
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      patch({
                        custom_rules: customRules.filter((_, itemIndex) => itemIndex !== index),
                      })
                    }
                    className="p-1 text-slate/40 transition hover:text-seal"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
              {customRules.length === 0 && (
                <div className="px-3 py-5 text-center text-[9.5px] text-slate">
                  {lang === "en" ? "No custom rules yet" : "暂无自定义规则"}
                </div>
              )}

              <div className="grid gap-2 border-t border-line bg-paper/50 p-3">
                <div className="grid gap-2 sm:grid-cols-[1fr_1.3fr]">
                  <input
                    value={newRule.name}
                    onChange={(event) => setNewRule({ ...newRule, name: event.target.value })}
                    placeholder={lang === "en" ? "Rule name" : "规则名称"}
                    className="input !py-2 text-[9.5px]"
                  />
                  <input
                    value={newRule.description}
                    onChange={(event) => setNewRule({ ...newRule, description: event.target.value })}
                    placeholder={
                      lang === "en"
                        ? "Requirement, e.g. no cross-border data transfer"
                        : "检查要求，例如：不得约定数据出境"
                    }
                    className="input !py-2 text-[9.5px]"
                  />
                </div>
                <div className="grid gap-2 sm:grid-cols-[1fr_80px_auto]">
                  <input
                    value={newRule.pattern}
                    onChange={(event) => setNewRule({ ...newRule, pattern: event.target.value })}
                    placeholder={
                      lang === "en"
                        ? "Regex, e.g. cross-border|offshore|export"
                        : "匹配正则，例如：境外|出境|跨境传输"
                    }
                    className="input !py-2 font-mono text-[9px]"
                  />
                  <select
                    value={newRule.severity}
                    onChange={(event) => setNewRule({ ...newRule, severity: event.target.value as Severity })}
                    className="select !py-2 text-[9.5px]"
                  >
                    <option value="high">{lang === "en" ? "High" : "高"}</option>
                    <option value="medium">{lang === "en" ? "Medium" : "中"}</option>
                    <option value="low">{lang === "en" ? "Low" : "低"}</option>
                  </select>
                  <button
                    onClick={() => {
                      if (!newRule.name.trim() || !newRule.description.trim() || !newRule.pattern.trim()) return;
                      patch({ custom_rules: [...customRules, { ...newRule }] });
                      setNewRule({ name: "", description: "", pattern: "", severity: "medium" });
                    }}
                    className="inline-flex items-center justify-center gap-1 bg-ink px-3 py-2 text-[9.5px] font-medium text-paper transition hover:bg-ink-2"
                  >
                    <Plus size={10} />
                    {lang === "en" ? "Add" : "添加"}
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Preview */}
        <aside className="h-fit border border-line bg-paper-3 xl:sticky xl:top-20">
          <div className="border-b border-line px-4 py-3">
            <div className="rule-label">Playbook preview</div>
            <div className="mt-1 font-display text-[20px] font-semibold">
              {lang === "en"
                ? appetites.find((item) => item.key === config.risk_appetite)?.enTitle
                : appetites.find((item) => item.key === config.risk_appetite)?.title}
              {lang === "en" ? " mode" : "模式"}
            </div>
          </div>
          <div className="space-y-0">
            {[
              [lang === "en" ? "Enabled rules" : "启用规则", `${rules.length - blocked.size} / ${rules.length}`],
              [lang === "en" ? "Liability cap" : "责任上限", `${config.liability_cap_multiple.toFixed(1)}× ${lang === "en" ? "fees" : "合同金额"}`],
              [lang === "en" ? "Payment terms" : "付款账期", `≤ ${config.max_payment_days} ${lang === "en" ? "days" : "天"}`],
              [lang === "en" ? "Mutual termination" : "对等解除", config.require_mutual_termination ? (lang === "en" ? "required" : "要求") : (lang === "en" ? "optional" : "不强制")],
              [lang === "en" ? "Background IP" : "背景 IP", config.require_ip_ownership ? (lang === "en" ? "retained" : "保留") : (lang === "en" ? "assignable" : "可转让")],
              [lang === "en" ? "Custom rules" : "自定义规则", `${customRules.length} ${lang === "en" ? "rules" : "条"}`],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex items-center justify-between border-b border-line/60 px-4 py-2.5 text-[9.5px]"
              >
                <span className="text-slate">{label}</span>
                <span className="font-mono text-[9px] text-ink">{value}</span>
              </div>
            ))}
          </div>
          <div className="px-4 py-4">
            <p className="text-[9px] leading-4 text-slate">
              {lang === "en"
              ? "The more conservative the playbook, the lower the score and the more warnings. Start with Balanced, then tune with business feedback."
              : "策略越保守，风险评分越低、提示越多。建议先用“均衡”模式跑一批合同，再按业务反馈微调。"}
            </p>
            <button onClick={save} disabled={saving} className="btn-seal mt-3 w-full">
              {saving ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
              {lang === "en" ? "Save playbook" : "保存策略"}
            </button>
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
