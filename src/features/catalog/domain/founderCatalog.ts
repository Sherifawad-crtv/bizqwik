import type { ClientWithPackage, GymClass } from "../../../shared/types";

// What the founder's catalog adds to the lists: a class's next date, who holds each plan, price per session.

/** The soonest session of a class that has not started yet. */
export function nextSessionOf(sessions: GymClass[], seriesId: string, now: number): GymClass | null {
  return sessions.filter((s) => s.seriesId === seriesId && s.status === "active" && Date.parse(s.startsAt) >= now).sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0] ?? null;
}

/** How many clients hold each group plan type right now. */
export function plansHeld(clients: ClientWithPackage[]): Map<string, number> {
  const held = new Map<string, number>();
  for (const c of clients) if (c.groupPlan?.planTypeId) held.set(c.groupPlan.planTypeId, (held.get(c.groupPlan.planTypeId) ?? 0) + 1);
  return held;
}

/** How many clients hold each PT bundle with sessions still to use. */
export function bundlesHeld(clients: ClientWithPackage[]): Map<string, number> {
  const held = new Map<string, number>();
  for (const c of clients) {
    const p = c.currentPackage;
    if (p && p.status === "active") held.set(p.bundleTypeId, (held.get(p.bundleTypeId) ?? 0) + 1);
  }
  return held;
}

/** What one session of a bundle costs. */
export const perSession = (price: number, sessions: number) => (sessions > 0 ? Math.round(price / sessions) : 0);
