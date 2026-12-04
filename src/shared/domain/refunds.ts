import type { RevenueMonth, RevenueReport } from "../types";

/** What the P&L endpoint (`accounting/pnl`) tells us per month, six months ending at the month asked for.
 * It is the single source for money definitions:
 *   revenue  = sales − refunds
 *   expenses = settled coach payouts + other expenses (rent, utilities …)
 *   profit   = revenue − expenses */
export interface PnlRefunds {
  trend: { month: string; netRevenue: number; refunds: number; coachPayouts: number; otherExpenses: number; totalExpenses: number; profit: number }[];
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

/** Month → the P&L's figures, merged from several P&L windows. */
export function pnlByMonth(windows: PnlRefunds[]): Map<string, PnlRefunds["trend"][number]> {
  const out = new Map<string, PnlRefunds["trend"][number]>();
  for (const w of windows) for (const m of w.trend) out.set(m.month, m);
  return out;
}

/** The same report restated on the P&L's definitions, so Overview and Accounting never disagree for a month:
 * revenue is net of refunds, `payouts` are the SETTLED coach payouts (what the P&L books), `otherExpenses` are
 * the logged expenses, and `profit` is revenue − payouts − otherExpenses. What coaches have earned but not yet
 * settled stays in `owedPayouts`. Months the P&L didn't return keep the report's own figures.
 * The breakdowns by service and type stay as sales, before refunds. */
export function applyPnl(report: RevenueReport, pnl: Map<string, PnlRefunds["trend"][number]>): RevenueReport {
  const restate = (r: RevenueMonth): RevenueMonth => {
    const p = pnl.get(r.month);
    if (!p) return { ...r, owedPayouts: r.payouts, otherExpenses: 0 };
    const revenue = r.revenue - p.refunds;
    return { month: r.month, revenue, payouts: p.coachPayouts, owedPayouts: Math.max(r.payouts, p.coachPayouts), otherExpenses: p.otherExpenses, profit: revenue - p.coachPayouts - p.otherExpenses };
  };
  const months = report.months.map(restate);
  const sum = (k: "revenue" | "payouts" | "profit" | "owedPayouts" | "otherExpenses") => months.reduce((a, m) => a + (m[k] ?? 0), 0);
  return {
    ...report,
    months,
    history: report.history?.map(restate),
    totals: { ...report.totals, revenue: sum("revenue"), payouts: sum("payouts"), profit: sum("profit"), owedPayouts: sum("owedPayouts"), otherExpenses: sum("otherExpenses") },
  };
}

/** The one line under every revenue figure that says what it is. */
export const revenueDefinition = (net: boolean) => (net ? "Net of refunds" : "Gross, before refunds");
