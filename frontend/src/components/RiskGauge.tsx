import clsx from "clsx";
import type { RiskLevel } from "../lib/types";
import { useI18n } from "../lib/i18n";

const tones: Record<RiskLevel, { stroke: string; text: string; soft: string }> = {
  critical: { stroke: "#B6472F", text: "text-rust", soft: "bg-rust/10" },
  high: { stroke: "#C77D24", text: "text-amber", soft: "bg-amber/10" },
  medium: { stroke: "#C6A15B", text: "text-[#8A6A2F]", soft: "bg-gold/15" },
  low: { stroke: "#2F7D5D", text: "text-moss", soft: "bg-moss/10" },
};

export function RiskGauge({
  score,
  level,
  size = 168,
  label,
}: {
  score: number;
  level: RiskLevel;
  size?: number;
  label?: string;
}) {
  const { t } = useI18n();
  const finalLabel = label ?? t("risk.overall");
  const stroke = 10;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.max(0, Math.min(100, score)) / 100);
  const tone = tones[level];

  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(14,27,42,0.08)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={tone.stroke}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 900ms cubic-bezier(.2,.8,.2,1)" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className={clsx("font-display text-[42px] font-semibold leading-none", tone.text)}>
          {score}
        </div>
        <div className="mt-1 text-[11px] tracking-wide text-slate">/ 100</div>
        <div
          className={clsx(
            "mt-2 rounded-full px-2.5 py-0.5 text-[11px] font-medium",
            tone.soft,
            tone.text,
          )}
        >
          {t(`risk.${level}`)}
        </div>
      </div>
      <span className="sr-only">
        {finalLabel} {score}, {t(`risk.${level}`)}
      </span>
    </div>
  );
}
