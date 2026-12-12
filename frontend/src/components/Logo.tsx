import clsx from "clsx";

export function Logo({
  dark = false,
  compact = false,
  className,
}: {
  dark?: boolean;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={clsx("flex items-center gap-3", className)}>
      <div
        className={clsx(
          "relative flex h-10 w-10 shrink-0 items-center justify-center border-[1.5px] border-seal",
          dark ? "bg-transparent" : "bg-transparent",
        )}
      >
        <span className="font-display text-[21px] font-semibold leading-none text-seal">契</span>
      </div>
      {!compact && (
        <div className="leading-none">
          <div
            className={clsx(
              "font-display text-[18px] font-semibold tracking-[0.02em]",
              dark ? "text-paper" : "text-ink",
            )}
          >
            契约盾
          </div>
          <div
            className={clsx(
              "mt-1.5 font-mono text-[8px] font-medium uppercase tracking-[0.26em]",
              dark ? "text-paper/40" : "text-slate",
            )}
          >
            ContractGuard
          </div>
        </div>
      )}
    </div>
  );
}
