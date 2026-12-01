import type { RevenueReport } from "../types";

/** What the P&L endpoint tells us about refunds: per month, six months ending at the month asked for. */
export interface PnlRefunds {
  trend: { month: string; refunds: number }[];
}

/** "YYYY-MM" minus `back` months. */
export function monthsBefore(month: string, back: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1 - back, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/** The P&L months to ask for so six-month windows cover `monthsBack` months up to `current`.
 * (The P&L endpoint returns the six months ending at the month asked for.) */
export function refundWindowEnds(current: string, monthsBack: number): string[] {
  const ends: string[] = [];
  for (let back = 0; back < monthsBack; back += 6) ends.push(monthsBefore(current, back));
  return ends;
}

/** Month → refunds, merged from several P&L windows. */
export function refundsByMonth(windows: PnlRefunds[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const w of windows) for (const m of w.trend) out.set(m.month, m.refunds);
  return out;
}

type Row = { month: string; revenue: number; payouts: number; profit: number };

/** The same report with refunds taken off each month's revenue (and so off profit): the "actual revenue"
 * the P&L shows. The breakdowns by service and type stay as sales, before refunds. */
export function netOfRefunds(report: RevenueReport, refunds: Map<string, number>): RevenueReport {
  const net = (r: Row): Row => {
    const revenue = r.revenue - (refunds.get(r.month) ?? 0);
    return { ...r, revenue, profit: revenue - r.payouts };
  };
  const months = report.months.map(net);
  const totalsRevenue = months.reduce((a, m) => a + m.revenue, 0);
  return {
    ...report,
    months,
    history: report.history?.map(net),
    totals: { ...report.totals, revenue: totalsRevenue, profit: totalsRevenue - report.totals.payouts },
  };
}

/** The one line under every revenue figure that says what it is. */
export const revenueDefinition = (net: boolean) => (net ? "Net of refunds" : "Gross, before refunds");
