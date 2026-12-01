import { endingSoon, planSummary } from "../../../shared/domain/deskStatus";
import type { BundleType, ClientWithPackage, GymClass } from "../../../shared/types";
import { isHappening, isOver } from "./schedule";

// What the desk's home shows besides the numbers. Pure functions: no React, no server calls.

/** How many clients need the desk's attention: plans about to run out (within a
 * week, or a pack nearly used up) and plans that have already ended. */
export function needsAttention(clients: ClientWithPackage[], bundleTypes: BundleType[]): { ending: number; expired: number } {
  return {
    ending: clients.filter((c) => endingSoon(c) !== null).length,
    expired: clients.filter((c) => planSummary(c, bundleTypes).tone === "expired").length,
  };
}

export type ClassState = "now" | "next" | "done" | null;

/** Today's classes in time order, each with where it stands: on now, next up
 * (the first still to come), done (over an hour ago), or neither. */
export function todaysClasses(classes: GymClass[], now: number): { cls: GymClass; state: ClassState }[] {
  const today = new Date(now).toDateString();
  const list = classes
    .filter((c) => c.status !== "cancelled" && new Date(c.startsAt).toDateString() === today)
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  const nextId = list.find((c) => !isOver(c, now) && !isHappening(c, now))?.id;
  return list.map((cls) => ({ cls, state: isHappening(cls, now) ? "now" : isOver(cls, now) ? "done" : cls.id === nextId ? "next" : null }));
}
