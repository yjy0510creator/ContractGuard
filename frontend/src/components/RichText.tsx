import clsx from "clsx";
import type { ReactNode } from "react";

function inline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={index} className="font-semibold text-ink">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={index}>{part}</span>;
  });
}

export function RichText({
  content,
  className,
}: {
  content: string;
  className?: string;
}) {
  const lines = content.split("\n");
  return (
    <div className={clsx("prose-legal", className)}>
      {lines.map((raw, index) => {
        const line = raw.trimEnd();
        if (!line.trim()) return <div key={index} className="h-2" />;
        if (line.startsWith("### ")) {
          return <h3 key={index}>{inline(line.slice(4))}</h3>;
        }
        if (line.startsWith("## ")) {
          return <h3 key={index}>{inline(line.slice(3))}</h3>;
        }
        if (line.startsWith("> ")) {
          return (
            <blockquote key={index}>{inline(line.slice(2))}</blockquote>
          );
        }
        const bullet = line.match(/^[-*]\s+(.*)$/);
        if (bullet) {
          return (
            <div key={index} className="my-1 flex gap-2">
              <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-gold" />
              <div>{inline(bullet[1])}</div>
            </div>
          );
        }
        const numbered = line.match(/^(\d+)\.\s+(.*)$/);
        if (numbered) {
          return (
            <div key={index} className="my-1 flex gap-2">
              <span className="mt-0.5 w-4 shrink-0 text-[11px] font-semibold text-gold">
                {numbered[1]}.
              </span>
              <div>{inline(numbered[2])}</div>
            </div>
          );
        }
        return <p key={index}>{inline(line)}</p>;
      })}
    </div>
  );
}
