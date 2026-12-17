import { format as formatDateFns, parseISO } from "date-fns";

export const CURRENCY = "UGX";

const ugx = new Intl.NumberFormat("en-UG", {
  style: "currency",
  currency: CURRENCY,
  maximumFractionDigits: 0,
});

const ugxCompact = new Intl.NumberFormat("en-UG", {
  style: "currency",
  currency: CURRENCY,
  notation: "compact",
  maximumFractionDigits: 1,
});

function toNumber(value: number | string | null | undefined): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string") {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

/** Amount in Ugandan shillings, no decimals: "UGX 1,250,000". */
export function formatUGX(value: number | string | null | undefined): string {
  return ugx.format(toNumber(value));
}

/** Shortened for chart axes and tight cards: "UGX 1.3M". */
export function formatCompactUGX(value: number | string | null | undefined): string {
  return ugxCompact.format(toNumber(value));
}

/** Plain number with thousands separators, no currency symbol. */
export function formatNumber(value: number | string | null | undefined): string {
  return new Intl.NumberFormat("en-UG", { maximumFractionDigits: 0 }).format(toNumber(value));
}

export function toNumberOrZero(value: number | string | null | undefined): number {
  return toNumber(value);
}

/** "12 Mar 2026". Returns an em dash when there is no date. */
export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  try {
    return formatDateFns(parseISO(value.length > 10 ? value.slice(0, 10) : value), "d MMM yyyy");
  } catch {
    return value;
  }
}

/** Today as a yyyy-MM-dd string, safe for <input type="date">. */
export function todayISO(): string {
  return formatDateFns(new Date(), "yyyy-MM-dd");
}

/** yyyy-MM for a date string or Date. */
export function monthKey(value: string | Date): string {
  const d = typeof value === "string" ? parseISO(value.slice(0, 10)) : value;
  return formatDateFns(d, "yyyy-MM");
}

/** The last n month keys, oldest first, ending with the current month. */
export function lastMonthKeys(n: number): string[] {
  const now = new Date();
  const keys: string[] = [];
  for (let i = n - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    keys.push(formatDateFns(d, "yyyy-MM"));
  }
  return keys;
}

/** "Mar 2026" for a yyyy-MM key. */
export function monthLabel(key: string): string {
  try {
    return formatDateFns(parseISO(`${key}-01`), "MMM yyyy");
  } catch {
    return key;
  }
}
