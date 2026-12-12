import clsx from "clsx";
import type { LucideIcon } from "lucide-react";

export function StatCard({
  label,
  value,
  suffix,
  hint,
  icon: Icon,
  tone = "ink",
}: {
  label: string;
  value: string | number;
  suffix?: string;
  hint?: string;
  icon: LucideIcon;
  tone?: "ink" | "gold" | "rust" | "moss";
}) {
  const tones = {
    ink: "bg-ink/5 text-ink",
    gold: "bg-gold/15 text-[#8A6A2F]",
    rust: "bg-rust/10 text-rust",
    moss: "bg-moss/10 text-moss",
  };
  return (
    <div className="card group relative overflow-hidden p-5 transition hover:-translate-y-0.5 hover:shadow-lift">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-[12px] font-medium text-slate">{label}</div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="font-display text-[30px] font-semibold leading-none tracking-tight">
              {value}
            </span>
            {suffix && <span className="text-[12px] text-slate">{suffix}</span>}
          </div>
          {hint && <div className="mt-2 text-[11px] text-slate/80">{hint}</div>}
        </div>
        <div className={clsx("rounded-xl p-2.5", tones[tone])}>
          <Icon size={18} />
        </div>
      </div>
      <div className="pointer-events-none absolute -bottom-6 -right-6 h-20 w-20 rounded-full bg-gold/[0.04] transition group-hover:bg-gold/[0.08]" />
    </div>
  );
}
