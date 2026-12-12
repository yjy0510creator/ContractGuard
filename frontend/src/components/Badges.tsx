import clsx from "clsx";
import type { RiskLevel, Severity } from "../lib/types";
import {
  levelStyles,
  riskLabels,
  severityLabels,
  severityStyles,
} from "../lib/format";

export function SeverityBadge({
  severity,
  className,
}: {
  severity: Severity;
  className?: string;
}) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium",
        severityStyles[severity],
        className,
      )}
    >
      <span
        className={clsx(
          "h-1.5 w-1.5 rounded-full",
          severity === "critical"
            ? "bg-rust"
            : severity === "high"
              ? "bg-amber"
              : severity === "medium"
                ? "bg-gold"
                : "bg-moss",
        )}
      />
      {severityLabels[severity]}
    </span>
  );
}

export function RiskBadge({
  level,
  score,
  className,
}: {
  level: RiskLevel;
  score?: number;
  className?: string;
}) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold",
        levelStyles[level],
        className,
      )}
    >
      {score !== undefined && <span className="tabular-nums">{score}</span>}
      <span>{riskLabels[level]}</span>
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  if (status === "completed") {
    return (
      <span className="inline-flex items-center gap-1.5 text-[12px] text-moss">
        <span className="h-1.5 w-1.5 rounded-full bg-moss" />
        已完成
      </span>
    );
  }
  if (status === "failed") {
    return (
      <span className="inline-flex items-center gap-1.5 text-[12px] text-rust">
        <span className="h-1.5 w-1.5 rounded-full bg-rust" />
        失败
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] text-amber">
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber" />
      审查中
    </span>
  );
}
