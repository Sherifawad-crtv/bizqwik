import { catOf } from "../../../shared/domain/activityText";
import { monthsBefore } from "../../../shared/domain/refunds";
import type { ActivityEntry, ClientWithPackage } from "../../../shared/types";
import { planFacts, type PlanFacts } from "./clientFilters";

// What a founder sees on one client: their plan, visits and purchases, worked out from the staff
// activity feed (there is no per-client history call yet). Pure functions.

const DAY = 86400000;

/** The feed entries that belong to this client (matched by id when the entry carries one, else by name). */
export function entriesOf(entries: ActivityEntry[], client: ClientWithPackage): ActivityEntry[] {
  return entries.filter((e) => (typeof e.meta?.clientId === "string" ? e.meta.clientId === client.id : e.clientName === client.name));
}

export const visitsOf = (entries: ActivityEntry[]) => entries.filter((e) => e.type === "check_in").sort((a, b) => b.at.localeCompare(a.at));
export const purchasesOf = (entries: ActivityEntry[]) => entries.filter((e) => catOf(e.type) === "sale" && (e.amount ?? 0) > 0).sort((a, b) => b.at.localeCompare(a.at));
const refundsOf = (entries: ActivityEntry[]) => entries.filter((e) => catOf(e.type) === "refund");

/** What they paid, net of refunds. */
export const spentOf = (entries: ActivityEntry[]) => purchasesOf(entries).reduce((s, e) => s + (e.amount ?? 0), 0) - refundsOf(entries).reduce((s, e) => s + Math.abs(e.amount ?? 0), 0);
/** Points earned so far. */
export const pointsOf = (entries: ActivityEntry[]) => entries.filter((e) => e.type === "points_earned").reduce((s, e) => s + (e.amount ?? 0), 0);

/** Visits per week over the last four weeks. */
export function visitsPerWeek(visits: ActivityEntry[], now: number): number {
  const recent = visits.filter((v) => now - Date.parse(v.at) <= 28 * DAY).length;
  return Math.round((recent / 4) * 10) / 10;
}

/** Visits in each of the last `n` months, oldest first. */
export function visitsByMonth(visits: ActivityEntry[], currentMonth: string, n = 6): { month: string; count: number }[] {
  return Array.from({ length: n }, (_, i) => monthsBefore(currentMonth, n - 1 - i)).map((month) => ({ month, count: visits.filter((v) => v.at.slice(0, 7) === month).length }));
}

export interface PlanCard {
  facts: PlanFacts;
  name: string;
  /** Share of the plan's time still ahead (1 = just started, 0 = over). */
  remaining: number;
}

export function planCard(c: ClientWithPackage, now: number): PlanCard {
  const facts = planFacts(c, now);
  const g = c.groupPlan ?? c.lastGroupPlan ?? null;
  const p = c.currentPackage;
  const start = g ? Date.parse(g.startsAt) : p ? Date.parse(p.purchaseDate) : now;
  const end = facts.endsOn ? Date.parse(`${facts.endsOn}T23:59:59Z`) : now;
  const remaining = facts.state !== "active" || end <= start ? 0 : Math.max(0, Math.min(1, (end - now) / (end - start)));
  return { facts, name: facts.planNames.join(" + "), remaining };
}
