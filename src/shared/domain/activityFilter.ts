import type { ActivityEntry } from "../types";

// The desk home's three numbers each open the activity list narrowed to what
// they count. Pure functions: no React, no server calls.

export type ActivityShow = "checkins" | "dropins" | "now";

export const ACTIVITY_SHOW_LABEL: Record<ActivityShow, string> = {
  checkins: "Checked in today",
  dropins: "Drop-ins today",
  now: "In the last 2 hours",
};

export const asActivityShow = (v: string | null): ActivityShow | null => (v === "checkins" || v === "dropins" || v === "now" ? v : null);

const TWO_HOURS = 2 * 3600000;

/** The entries a number counts: check-ins today, drop-ins today, or either in the last two hours. */
export function filterActivity(entries: ActivityEntry[], show: ActivityShow | null, now: number): ActivityEntry[] {
  if (!show) return entries;
  const day = new Date(now).toDateString();
  const today = (e: ActivityEntry) => new Date(e.at).toDateString() === day;
  if (show === "checkins") return entries.filter((e) => e.type === "check_in" && today(e));
  if (show === "dropins") return entries.filter((e) => e.type === "sale_dropin" && today(e));
  return entries.filter((e) => (e.type === "check_in" || e.type === "sale_dropin") && now - Date.parse(e.at) <= TWO_HOURS);
}
