import type { RiskLevel, Severity } from "./types";

export const severityLabels: Record<Severity, string> = {
  critical: "极高",
  high: "高",
  medium: "中",
  low: "低",
};

export const riskLabels: Record<RiskLevel, string> = {
  critical: "极高风险",
  high: "高风险",
  medium: "中风险",
  low: "低风险",
};

export const severityStyles: Record<Severity, string> = {
  critical: "bg-rust/10 text-rust border-rust/20",
  high: "bg-amber/10 text-amber border-amber/20",
  medium: "bg-gold/15 text-[#8A6A2F] border-gold/30",
  low: "bg-moss/10 text-moss border-moss/20",
};

export const severityDot: Record<Severity, string> = {
  critical: "bg-rust",
  high: "bg-amber",
  medium: "bg-gold",
  low: "bg-moss",
};

export const levelStyles: Record<RiskLevel, string> = {
  critical: "bg-rust text-white",
  high: "bg-amber text-white",
  medium: "bg-gold text-ink",
  low: "bg-moss text-white",
};

export const severityScore: Record<Severity, number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

function parseDate(value: string): Date {
  // SQLite 返回的 UTC 时间可能不带时区后缀，按 UTC 解析，避免出现 8 小时偏差。
  const normalized = /(?:Z|[+-]\d{2}:?\d{2})$/.test(value) ? value : `${value}Z`;
  return new Date(normalized);
}

function uiLocale(): string {
  return localStorage.getItem("cg_lang") === "en" ? "en-US" : "zh-CN";
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = parseDate(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(uiLocale(), {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const date = parseDate(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(uiLocale(), {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function relativeTime(value: string | null | undefined): string {
  if (!value) return "—";
  const date = parseDate(value).getTime();
  if (Number.isNaN(date)) return "—";
  const english = localStorage.getItem("cg_lang") === "en";
  const diff = Date.now() - date;
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return english ? "just now" : "刚刚";
  if (minutes < 60) return english ? `${minutes} min ago` : `${minutes} 分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return english ? `${hours} h ago` : `${hours} 小时前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return english ? `${days} d ago` : `${days} 天前`;
  return formatDate(value);
}

export function clampScore(score: number): number {
  return Math.max(0, Math.min(100, score));
}

export function scoreTone(score: number): string {
  if (score >= 80) return "text-moss";
  if (score >= 60) return "text-[#8A6A2F]";
  if (score >= 40) return "text-amber";
  return "text-rust";
}

export function formatDuration(ms: number | null | undefined): string {
  if (!ms || ms <= 0) return "<100ms";
  if (ms < 1000) return `${Math.max(1, Math.round(ms))}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

export function clauseRef(clause: { index: number; heading: string } | null | undefined): string {
  const english = localStorage.getItem("cg_lang") === "en";
  if (!clause || clause.index <= 0) return english ? "Preamble" : "合同首部";
  return english ? `Article ${clause.index}` : `第${clause.index}条`;
}

export function clauseLabel(clause: { index: number; heading: string } | null | undefined): string {
  const english = localStorage.getItem("cg_lang") === "en";
  if (!clause || clause.index <= 0) return english ? "Preamble" : "合同首部";
  const title = clause.heading
    .replace(/^第[一二三四五六七八九十百零〇\d]+条\s*/, "")
    .replace(/^(?:ARTICLE|Article)\s+\d+[.:：]?\s*/, "")
    .trim();
  return english
    ? `Article ${clause.index}${title ? ` · ${title}` : ""}`
    : `第${clause.index}条${title ? ` · ${title}` : ""}`;
}
