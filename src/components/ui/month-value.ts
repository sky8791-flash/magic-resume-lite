export type MonthValue = { year: number; month: number };

const MONTH_PATTERN = /^(\d{4})\s*[-/.]?\s*(\d{1,2})?$/;

/** Parses "2024/07", "2024-7", "2024.07", "2024" or "2024年7月" into a month. */
export function parseMonthValue(input: string): MonthValue | null {
  const raw = input.trim();
  if (!raw) return null;

  const normalized = raw.replace(/[年月]/g, "/").replace(/[日号]$/g, "");
  const match = normalized.match(MONTH_PATTERN);
  if (!match) return null;

  const year = Number(match[1]);
  const month = match[2] ? Number(match[2]) : 1;
  if (!Number.isFinite(year) || year < 1900 || year > 2200) return null;
  if (!Number.isFinite(month) || month < 1 || month > 12) return null;

  return { year, month };
}

export function formatMonthValue(value: MonthValue): string {
  return `${value.year}/${String(value.month).padStart(2, "0")}`;
}

/** Normalizes loose user input into the stored "YYYY/MM" contract, or "" when empty. */
export function normalizeMonthText(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return "";
  const parsed = parseMonthValue(trimmed);
  return parsed ? formatMonthValue(parsed) : trimmed;
}

export const PRESENT_VALUES = new Set(["至今", "Present", "Now"]);
