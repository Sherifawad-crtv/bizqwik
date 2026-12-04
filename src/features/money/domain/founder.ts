import type { RevenueReport } from "../../../shared/types";
import { hasHistoryForChange } from "../../../shared/domain/historyForChange";

// The founder's Overview. Every money figure on it comes from the same place as
// Accounting's profit and loss, month by month, so the two always agree:
//   profit = revenue net of refunds − other expenses − coach payouts.
// Pure functions: no React, no server calls.

/** One month of the profit and loss, as the Overview needs it. */
export interface PnlRow {
  month: string;
  /** Sales minus refunds. */
  netRevenue: number;
  coachPayouts: number;
  /** Expenses other than coach payouts. */
  otherExpenses: number;
}

/** The P&L endpoint answers with six months ending at the month asked for. */
export interface PnlWindow {
  trend: PnlRow[];
}

export interface Totals {
  revenue: number;
  expenses: number;
  payouts: number;
  profit: number;
}

export const profitOf = (r: Pick<PnlRow, "netRevenue" | "otherExpenses" | "coachPayouts">) => r.netRevenue - r.otherExpenses - r.coachPayouts;

export function totalsOf(rows: PnlRow[]): Totals {
  const sum = (f: (r: PnlRow) => number) => rows.reduce((a, r) => a + f(r), 0);
  return { revenue: sum((r) => r.netRevenue), expenses: sum((r) => r.otherExpenses), payouts: sum((r) => r.coachPayouts), profit: sum(profitOf) };
}

/** Rows from several P&L windows, oldest first, one per month, none after `current`. */
export function mergeWindows(windows: PnlWindow[], current: string): PnlRow[] {
  const byMonth = new Map<string, PnlRow>();
  for (const w of windows) for (const r of w.trend) byMonth.set(r.month, r);
  return [...byMonth.values()].filter((r) => r.month <= current).sort((a, b) => a.month.localeCompare(b.month));
}

const hasActivity = (r: PnlRow) => r.netRevenue !== 0 || r.coachPayouts !== 0 || r.otherExpenses !== 0;

export interface FounderView {
  /** The months the range covers (shorter than asked when the business is younger). */
  shown: PnlRow[];
  totals: Totals;
  /** The same length of time just before, when there is enough history to compare with. */
  previous: Totals | null;
  /** There is data but too little to say how it changed. */
  firstMonths: boolean;
  /** How many months have any activity. */
  depth: number;
  /** The month-by-month chart: the business so far, up to a year. */
  trend: PnlRow[];
  report: RevenueReport;
}

/** The overview for a range of `n` months ending at the current month. */
export function founderView(rows: PnlRow[], report: RevenueReport, n: number): FounderView {
  const first = rows.findIndex(hasActivity);
  const depth = first < 0 ? 0 : rows.length - first;
  const shown = rows.slice(-Math.min(n, Math.max(1, depth)));
  const before = rows.slice(Math.max(0, rows.length - 2 * n), rows.length - n);
  const canCompare = depth > n && hasHistoryForChange(depth);
  return {
    shown,
    totals: totalsOf(shown),
    previous: canCompare ? totalsOf(before) : null,
    firstMonths: depth > 0 && !hasHistoryForChange(depth),
    depth,
    trend: first < 0 ? rows.slice(-1) : rows.slice(Math.max(first, rows.length - 12)),
    report,
  };
}

/** A change in percent, or null when there is nothing before to compare with. */
export const changePct = (cur: number, prev: number | null | undefined) => (prev && prev > 0 ? ((cur - prev) / prev) * 100 : null);

/** Each slice as a share of the whole, for the "where the money came from" bars. */
export function shares<T extends { amount: number }>(slices: T[]): (T & { share: number })[] {
  const total = slices.reduce((s, x) => s + x.amount, 0);
  return slices.map((s) => ({ ...s, share: total > 0 ? s.amount / total : 0 }));
}
