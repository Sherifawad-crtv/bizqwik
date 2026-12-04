import { catOf, metaStr, type Cat } from "../../../shared/domain/activityText";
import type { ActivityEntry } from "../../../shared/types";

// The founder's Activity: the feed and the logs as one list in plain words, points folded into what earned
// them, and flags where two entries contradict each other. Pure functions.

export type ActivityChip = "all" | "sales" | "refunds" | "checkins" | "classes";
export const ACTIVITY_CHIPS: ActivityChip[] = ["all", "sales", "refunds", "checkins", "classes"];

export interface Event {
  entry: ActivityEntry;
  cat: Cat;
  /** Points this event earned, folded in from the separate "earned points" entry. */
  points: number;
  /** A plain-words note when this entry contradicts another one. */
  flag: { key: "twice"; minutes: number } | { key: "arrivedNoShow" } | null;
}

const FOLD_MS = 120_000;
const TWICE_MS = 30 * 60_000;
const at = (e: ActivityEntry) => Date.parse(e.at);

export function toEvents(entries: ActivityEntry[]): Event[] {
  const sorted = [...entries].sort((a, b) => at(b) - at(a));
  const base = sorted.filter((e) => catOf(e.type) !== "points" && !e.type.startsWith("wallet_reward"));
  const events = new Map<string, Event>(base.map((entry) => [entry.id, { entry, cat: catOf(entry.type), points: 0, flag: null }]));

  // Points belong to the sale or check-in that earned them: same client, closest in time.
  const loose: Event[] = [];
  for (const p of sorted.filter((e) => catOf(e.type) === "points")) {
    const source = base
      .filter((e) => e.clientName === p.clientName && ["sale", "checkin"].includes(catOf(e.type)) && Math.abs(at(e) - at(p)) <= FOLD_MS)
      .sort((a, b) => Math.abs(at(a) - at(p)) - Math.abs(at(b) - at(p)))[0];
    if (source) events.get(source.id)!.points += p.amount ?? 0;
    else loose.push({ entry: p, cat: "points", points: 0, flag: null });
  }

  // The same person checked in twice within half an hour.
  const checkins = base.filter((e) => e.type === "check_in");
  for (const e of checkins) {
    const earlier = checkins.find((o) => o.id !== e.id && o.clientName === e.clientName && at(o) < at(e) && at(e) - at(o) <= TWICE_MS);
    if (earlier) events.get(e.id)!.flag = { key: "twice", minutes: Math.max(1, Math.round((at(e) - at(earlier)) / 60_000)) };
  }
  // The same booking marked arrived and no-show.
  for (const e of base.filter((x) => x.type === "booking_no_show")) {
    const key = metaStr(e.meta, "bookingId") ?? `${e.clientName}|${metaStr(e.meta, "title")}`;
    const clash = base.find((o) => o.type === "booking_arrived" && (metaStr(o.meta, "bookingId") ?? `${o.clientName}|${metaStr(o.meta, "title")}`) === key);
    if (clash) {
      events.get(e.id)!.flag = { key: "arrivedNoShow" };
      events.get(clash.id)!.flag = { key: "arrivedNoShow" };
    }
  }
  return [...events.values(), ...loose].sort((a, b) => at(b.entry) - at(a.entry));
}

export function matchesChip(e: Event, chip: ActivityChip): boolean {
  if (chip === "all") return true;
  if (chip === "sales") return e.cat === "sale";
  if (chip === "refunds") return e.cat === "refund";
  if (chip === "checkins") return e.cat === "checkin";
  return e.cat === "class";
}

/** Events grouped by calendar day, newest first. */
export function byDay(events: Event[]): { day: string; events: Event[] }[] {
  const map = new Map<string, Event[]>();
  for (const e of events) map.set(e.entry.at.slice(0, 10), [...(map.get(e.entry.at.slice(0, 10)) ?? []), e]);
  return [...map.entries()].map(([day, list]) => ({ day, events: list }));
}

/** The sale a refund undoes: the latest earlier sale to the same client for the same amount. */
export function originalSale(refund: ActivityEntry, all: ActivityEntry[]): ActivityEntry | null {
  const amount = Math.abs(refund.amount ?? 0);
  return all.filter((e) => catOf(e.type) === "sale" && e.clientName === refund.clientName && Math.abs(e.amount ?? 0) === amount && at(e) <= at(refund)).sort((a, b) => at(b) - at(a))[0] ?? null;
}

/** What to show as the amount: refunds read negative. */
export const signedAmount = (e: Event): number | null => (e.entry.amount == null || e.cat === "points" ? null : e.cat === "refund" ? -Math.abs(e.entry.amount) : e.entry.amount);
