import type { ClientWithPackage, Rollup, Tier } from "../../../shared/types";
import type { MonthRollups } from "./payroll";
import { monthsBefore } from "../../../shared/domain/refunds";
import type { PackageWithNames } from "./types";

// One coach's profile: their months side by side, what they sold, who their private
// clients are. Pure functions.

export interface MonthEntry {
  month: string;
  row: Rollup | null;
}

/** This coach's row in each month of the year (null where they have none), oldest first. */
export function monthEntries(year: MonthRollups[], coachId: string): MonthEntry[] {
  return year.map((m) => ({ month: m.month, row: m.rows.find((r) => r.coachId === coachId) ?? null }));
}

export const entryFor = (entries: MonthEntry[], month: string) => entries.find((e) => e.month === month)?.row ?? null;
export const previousEntry = (entries: MonthEntry[], month: string) => entryFor(entries, monthsBefore(month, 1));

/** Private training sold in a month: what it came to and how many bundles. */
export function ptSold(packages: PackageWithNames[]) {
  return { amount: packages.reduce((s, p) => s + p.priceAtSale, 0), bundles: packages.length };
}

/** A change in percent, or null when there is nothing before to compare with. */
export const pctChange = (cur: number, prev: number | null | undefined) => (prev && prev > 0 ? ((cur - prev) / prev) * 100 : null);

/** The tier a coach is on. */
export const tierOf = (tiers: Tier[], tierId: string | null) => tiers.find((t) => t.id === tierId) ?? null;

export interface PtClient {
  client: ClientWithPackage;
  left: number;
  total: number;
  until: string;
  /** Out of sessions, ended, or a week from ending: time to renew. */
  renewDue: boolean;
  ended: boolean;
}

const DAY = 86400000;

/** The coach's private-training clients (anyone who holds a package with them), those who need to renew first. */
export function ptClients(clients: ClientWithPackage[], coachId: string, now: number = Date.now()): PtClient[] {
  return clients
    .filter((c) => c.assignedCoachId === coachId && c.currentPackage)
    .map((c) => {
      const p = c.currentPackage!;
      const ended = p.status !== "active";
      const daysLeft = Math.ceil((Date.parse(p.expiryDate) - now) / DAY);
      return { client: c, left: p.sessionsRemaining, total: p.sessionsIncluded, until: p.expiryDate.slice(0, 10), ended, renewDue: ended || p.sessionsRemaining <= 2 || daysLeft <= 7 };
    })
    .sort((a, b) => Number(b.renewDue) - Number(a.renewDue) || a.client.name.localeCompare(b.client.name));
}

/** Sessions grouped by day, newest day first. */
export function byDay<T extends { date: string }>(sessions: T[]): { date: string; sessions: T[] }[] {
  const map = new Map<string, T[]>();
  for (const s of sessions) map.set(s.date, [...(map.get(s.date) ?? []), s]);
  return [...map.entries()].map(([date, list]) => ({ date, sessions: list })).sort((a, b) => b.date.localeCompare(a.date));
}
