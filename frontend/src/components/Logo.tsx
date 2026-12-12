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
          "relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
          dark ? "bg-paper/10 ring-1 ring-paper/20" : "bg-ink",
        )}
      >
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <path
            d="M20 4.5 32 9.5v9c0 7.4-5 13-12 15-7-2-12-7.6-12-15v-9l12-5Z"
            fill="none"
            stroke="#C6A15B"
            strokeWidth="1.8"
          />
          <path
            d="M14 17.5h12M14 22h8"
            stroke={dark ? "#F6F3EC" : "#F6F3EC"}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="m13.5 28 2.8 2.8L22 24.6"
            fill="none"
            stroke="#C6A15B"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {!compact && (
        <div className="leading-none">
          <div
            className={clsx(
              "font-display text-[17px] font-semibold tracking-wide",
              dark ? "text-paper" : "text-ink",
            )}
          >
            契约盾
          </div>
          <div
            className={clsx(
              "mt-1 text-[9px] font-medium uppercase tracking-[0.28em]",
              dark ? "text-paper/45" : "text-slate",
            )}
          >
            ContractGuard
          </div>
        </div>
      )}
    </div>
  );
}
