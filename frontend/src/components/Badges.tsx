import clsx from "clsx";
import type { RiskLevel, Severity } from "../lib/types";
import { levelStyles, severityStyles } from "../lib/format";
import { useI18n } from "../lib/i18n";

export function SeverityBadge({
  severity,
  className,
}: {
  severity: Severity;
  className?: string;
}) {
  const { t } = useI18n();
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
      {t(`risk.${severity}`)}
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
  const { t } = useI18n();
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold",
        levelStyles[level],
        className,
      )}
    >
      {score !== undefined && <span className="tabular-nums">{score}</span>}
      <span>{t(`risk.${level}`)}</span>
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const { t } = useI18n();
  if (status === "completed") {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-wider text-moss">
        <span className="h-1.5 w-1.5 bg-moss" />
        {t("common.completed")}
      </span>
    );
  }
  if (status === "failed") {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-wider text-seal">
        <span className="h-1.5 w-1.5 bg-seal" />
        {t("common.failed")}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-wider text-amber">
      <span className="h-1.5 w-1.5 animate-pulse bg-amber" />
      {t("common.analyzing")}
    </span>
  );
}
