import { stillLogging } from "./payroll";
import type { MonthRollups } from "./payroll";
import { monthsBefore } from "../../../shared/domain/refunds";
import type { Rollup } from "../../../shared/types";

// The Team screen's rules: how the roster is grouped, what badge a coach's month wears, and
// which earlier months are still waiting to be settled. Pure functions.

export type Badge = "logging" | "awaiting" | "partPaid" | "paid";

/** The badge a coach's month wears. */
export function badgeOf(r: Pick<Rollup, "state" | "paidAmount">): Badge {
  if (r.state === "paid") return "paid";
  if (r.state === "settled") return r.paidAmount > 0 ? "partPaid" : "awaiting";
  return "logging";
}

/** Coaches still logging come first, then those whose month is settled (awaiting pay or paid). */
export function groupRoster(rows: Rollup[]): { logging: Rollup[]; settled: Rollup[] } {
  const byName = (a: Rollup, b: Rollup) => a.name.localeCompare(b.name);
  return {
    logging: rows.filter((r) => r.state === "logging").sort(byName),
    settled: rows.filter((r) => r.state !== "logging").sort(byName),
  };
}

/** Months before `current` in which someone logged sessions that were never settled, oldest first. */
export function earlierUnsettled(year: MonthRollups[], current: string): string[] {
  return year
    .filter((m) => m.month < current && m.rows.some((r) => r.state === "logging" && r.count > 0))
    .map((m) => m.month)
    .sort();
}

export const loggingCount = stillLogging;

/** Month key one step back or forward. */
export const stepMonth = (month: string, by: -1 | 1) => monthsBefore(month, -by);

/** What a coach month is worth: the amounts the confirmation recaps. */
export function recapNumbers(r: Rollup) {
  return { sessions: r.count, group: r.groupTotal, private: r.privateTotal, total: r.total, left: r.remaining };
}
