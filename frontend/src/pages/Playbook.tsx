import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import {
  Check,
  Loader2,
  Plus,
  Rocket,
  Save,
  Scale,
  Shield,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { api } from "../lib/api";
import type { Playbook, PlaybookConfig, Rule, Severity } from "../lib/types";
import { SeverityBadge } from "../components/Badges";

const appetites = [
  {
    key: "conservative" as const,
    title: "保守",
    icon: Shield,
    text: "宁可错杀，不可放过。适合高价值、强监管、涉外项目。",
    effect: "风险扣分 +18%",
  },
  {
    key: "balanced" as const,
    title: "均衡",
    icon: Scale,
    text: "风险与效率并重。适合大多数销售、采购与服务合同。",
    effect: "标准评分",
  },
  {
    key: "aggressive" as const,
    title: "进取",
    icon: Rocket,
    text: "优先成单，快速放行。适合标准化、低金额、可替换的合同。",
    effect: "风险扣分 -15%",
  },
];

export function PlaybookPage() {
  const [playbook, setPlaybook] = useState<Playbook | null>(null);
  const [rules, setRules] = useState<Rule[]>([]);
  const [config, setConfig] = useState<PlaybookConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const [showBlocked, setShowBlocked] = useState(false);
  const [newRule, setNewRule] = useState<{ name: string; description: string; severity: Severity }>({
    name: "",
    description: "",
    severity: "medium",
  });

  useEffect(() => {
    Promise.all([api.playbook(), api.rules()])
      .then(([item, ruleList]) => {
        setPlaybook(item);
        setConfig(item.config);
        setRules(ruleList);
      })
      .finally(() => setLoading(false));
  }, []);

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
      showToast("审查策略已保存，将应用于新审查的合同");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "保存失败");
    } finally {
      setSaving(false);
    }
  };

  if (loading || !config) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 animate-pulse rounded bg-ink/[0.06]" />
        <div className="h-64 animate-pulse rounded-2xl bg-ink/[0.05]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="eyebrow">Playbook</div>
          <h1 className="mt-2 font-display text-[28px] font-semibold tracking-tight sm:text-[32px]">
            审查策略
          </h1>
          <p className="mt-1.5 text-[12px] text-slate">
            把公司的风险偏好、付款底线和禁用条款，变成一套可执行的审查标准。
          </p>
        </div>
        <button onClick={save} disabled={saving} className="btn-primary">
          {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          保存策略
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {appetites.map((item) => {
          const active = config.risk_appetite === item.key;
          return (
            <button
              key={item.key}
              onClick={() => patch({ risk_appetite: item.key })}
              className={clsx(
                "relative rounded-2xl border p-5 text-left transition",
                active
                  ? "border-gold/60 bg-gold/[0.07] shadow-card"
                  : "border-ink/[0.08] bg-white/50 hover:border-ink/20 hover:bg-white/80",
              )}
            >
              {active && (
                <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-gold text-ink">
                  <Check size={12} />
                </span>
              )}
              <div
                className={clsx(
                  "flex h-9 w-9 items-center justify-center rounded-xl",
                  active ? "bg-ink text-gold" : "bg-ink/[0.05] text-slate",
                )}
              >
                <item.icon size={17} />
              </div>
              <div className="mt-3 text-[14px] font-semibold">{item.title}</div>
              <p className="mt-1.5 text-[10.5px] leading-5 text-slate">{item.text}</p>
              <div className="mt-3 inline-flex rounded-full bg-ink/[0.04] px-2 py-0.5 text-[9px] font-medium text-slate">
                {item.effect}
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.3fr_0.7fr]">
        <div className="space-y-5">
          <div className="card p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <SlidersHorizontal size={15} className="text-[#8A6A2F]" />
              <h2 className="text-[14px] font-semibold">核心审查参数</h2>
            </div>

            <div className="mt-5 space-y-6">
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-[11.5px] font-medium">赔偿责任上限</label>
                  <span className="rounded-full bg-ink/[0.05] px-2 py-0.5 text-[10px] font-semibold tabular-nums">
                    {config.liability_cap_multiple.toFixed(1)} × 合同金额
                  </span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={3}
                  step={0.5}
                  value={config.liability_cap_multiple}
                  onChange={(event) =>
                    patch({ liability_cap_multiple: Number(event.target.value) })
                  }
                  className="mt-3 w-full accent-[#C6A15B]"
                />
                <div className="mt-1 flex justify-between text-[9px] text-slate">
                  <span>0.5× 保守</span>
                  <span>1× 行业常见</span>
                  <span>3× 高保障</span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="text-[11.5px] font-medium">最长可接受付款账期</label>
                  <span className="rounded-full bg-ink/[0.05] px-2 py-0.5 text-[10px] font-semibold tabular-nums">
                    {config.max_payment_days} 天
                  </span>
                </div>
                <input
                  type="range"
                  min={30}
                  max={120}
                  step={15}
                  value={config.max_payment_days}
                  onChange={(event) =>
                    patch({ max_payment_days: Number(event.target.value) })
                  }
                  className="mt-3 w-full accent-[#C6A15B]"
                />
                <div className="mt-1 flex justify-between text-[9px] text-slate">
                  <span>30 天</span>
                  <span>60 天</span>
                  <span>120 天</span>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  {
                    key: "require_mutual_termination" as const,
                    title: "要求对等解除权",
                    text: "甲方无理由解除时，应结算已完成工作量并支付补偿。",
                  },
                  {
                    key: "require_ip_ownership" as const,
                    title: "保留背景知识产权",
                    text: "只转让定制成果，保留通用组件与背景技术。",
                  },
                ].map((item) => (
                  <button
                    key={item.key}
                    onClick={() => patch({ [item.key]: !config[item.key] })}
                    className={clsx(
                      "flex items-start gap-3 rounded-xl border p-3.5 text-left transition",
                      config[item.key]
                        ? "border-moss/25 bg-moss/[0.04]"
                        : "border-ink/10 bg-white/40",
                    )}
                  >
                    <span
                      className={clsx(
                        "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition",
                        config[item.key]
                          ? "border-moss bg-moss text-white"
                          : "border-ink/20 bg-white",
                      )}
                    >
                      {config[item.key] && <Check size={10} />}
                    </span>
                    <span>
                      <span className="block text-[11px] font-medium">{item.title}</span>
                      <span className="mt-0.5 block text-[9.5px] leading-4 text-slate">
                        {item.text}
                      </span>
                    </span>
                  </button>
                ))}
              </div>

              <div>
                <label className="mb-1.5 block text-[11.5px] font-medium">首选争议管辖地</label>
                <select
                  value={config.preferred_jurisdiction}
                  onChange={(event) => patch({ preferred_jurisdiction: event.target.value })}
                  className="w-full rounded-xl border border-ink/10 bg-white/60 px-3 py-2.5 text-[11.5px] outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/15"
                >
                  {["乙方所在地", "被告所在地", "合同签订地", "上海仲裁委员会", "深圳国际仲裁院"].map(
                    (item) => (
                      <option key={item}>{item}</option>
                    ),
                  )}
                </select>
              </div>
            </div>
          </div>

          <div className="card p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[14px] font-semibold">禁用规则</h2>
                <p className="mt-1 text-[10.5px] text-slate">
                  被禁用的规则不会出现在审查结果中，适用于明确不敏感的合同类型。
                </p>
              </div>
              <button
                onClick={() => setShowBlocked((value) => !value)}
                className="text-[10.5px] font-medium text-[#8A6A2F] hover:underline"
              >
                {showBlocked ? "收起" : `管理（${blocked.size}）`}
              </button>
            </div>

            {showBlocked && (
              <div className="mt-4 grid max-h-[280px] gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
                {rules.map((rule) => (
                  <button
                    key={rule.id}
                    onClick={() => toggleBlocked(rule.id)}
                    className={clsx(
                      "flex items-start gap-2 rounded-lg border px-2.5 py-2 text-left transition",
                      blocked.has(rule.id)
                        ? "border-rust/25 bg-rust/[0.04]"
                        : "border-ink/[0.07] bg-white/40 hover:border-ink/20",
                    )}
                  >
                    <span
                      className={clsx(
                        "mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border",
                        blocked.has(rule.id)
                          ? "border-rust bg-rust text-white"
                          : "border-ink/20 bg-white",
                      )}
                    >
                      {blocked.has(rule.id) && <Check size={8} />}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[10px] font-medium">{rule.title}</span>
                      <span className="text-[8.5px] text-slate">{rule.category}</span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="card p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[14px] font-semibold">企业自定义规则</h2>
                <p className="mt-1 text-[10.5px] text-slate">
                  在 22 条内置规则之外，补充你的行业特殊要求。
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              {customRules.map((rule, index) => (
                <div
                  key={`${rule.name}-${index}`}
                  className="flex items-center gap-3 rounded-xl border border-ink/[0.08] bg-white/50 px-3 py-2.5"
                >
                  <SeverityBadge severity={rule.severity} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-medium">{rule.name}</div>
                    <div className="truncate text-[9.5px] text-slate">{rule.description}</div>
                  </div>
                  <button
                    onClick={() =>
                      patch({
                        custom_rules: customRules.filter((_, itemIndex) => itemIndex !== index),
                      })
                    }
                    className="rounded p-1 text-slate/50 hover:bg-rust/10 hover:text-rust"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
              {customRules.length === 0 && (
                <div className="rounded-xl border border-dashed border-ink/15 px-3 py-4 text-center text-[10px] text-slate">
                  暂无自定义规则
                </div>
              )}
            </div>

            <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_1.2fr_auto_auto]">
              <input
                value={newRule.name}
                onChange={(event) => setNewRule({ ...newRule, name: event.target.value })}
                placeholder="规则名称"
                className="rounded-lg border border-ink/10 bg-white/60 px-2.5 py-2 text-[10.5px] outline-none focus:border-gold"
              />
              <input
                value={newRule.description}
                onChange={(event) =>
                  setNewRule({ ...newRule, description: event.target.value })
                }
                placeholder="检查要求，例如：不得约定数据出境"
                className="rounded-lg border border-ink/10 bg-white/60 px-2.5 py-2 text-[10.5px] outline-none focus:border-gold"
              />
              <select
                value={newRule.severity}
                onChange={(event) =>
                  setNewRule({ ...newRule, severity: event.target.value as Severity })
                }
                className="rounded-lg border border-ink/10 bg-white/60 px-2 py-2 text-[10.5px] outline-none focus:border-gold"
              >
                <option value="high">高</option>
                <option value="medium">中</option>
                <option value="low">低</option>
              </select>
              <button
                onClick={() => {
                  if (!newRule.name.trim() || !newRule.description.trim()) return;
                  patch({ custom_rules: [...customRules, { ...newRule }] });
                  setNewRule({ name: "", description: "", severity: "medium" });
                }}
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-ink px-3 py-2 text-[10px] font-medium text-paper transition hover:bg-ink-soft"
              >
                <Plus size={11} />
                添加
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="card sticky top-24 p-5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate">
              策略预览
            </div>
            <div className="mt-3 font-display text-[20px] font-semibold">
              {appetites.find((item) => item.key === config.risk_appetite)?.title}模式
            </div>
            <p className="mt-1 text-[10.5px] leading-5 text-slate">
              当前策略将用于新上传合同的审查；已完成的合同可在详情页手动重新审查。
            </p>

            <div className="mt-4 space-y-2.5">
              {[
                ["启用规则", `${rules.length - blocked.size} / ${rules.length}`],
                ["责任上限", `${config.liability_cap_multiple.toFixed(1)}× 合同金额`],
                ["付款账期", `≤ ${config.max_payment_days} 天`],
                ["对等解除", config.require_mutual_termination ? "要求" : "不强制"],
                ["背景 IP", config.require_ip_ownership ? "保留" : "可转让"],
                ["自定义规则", `${customRules.length} 条`],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between text-[10.5px]">
                  <span className="text-slate">{label}</span>
                  <span className="font-medium">{value}</span>
                </div>
              ))}
            </div>

            <div className="mt-4 rounded-xl bg-gold/[0.08] p-3 text-[9.5px] leading-5 text-ink/65">
              提示：策略越保守，风险评分越低、提示越多；建议先用「均衡」模式跑一批合同，再按业务反馈微调。
            </div>

            <button onClick={save} disabled={saving} className="btn-primary mt-4 w-full">
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              保存策略
            </button>
          </div>
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-[70] -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-[11px] font-medium text-paper shadow-lift">
          {toast}
        </div>
      )}
    </div>
  );
}
