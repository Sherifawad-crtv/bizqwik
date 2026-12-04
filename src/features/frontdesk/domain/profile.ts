import type { ActivityEntry, BundleType, ClientWithPackage, GymClass } from "../../../shared/types";
import { DAY, endingSoon, planSummary } from "../../../shared/domain/deskStatus";

// What a client's profile shows, worked out from the client row and the staff
// activity log. Pure functions: no React, no server calls. Words are English
// keys; the screen translates them.

const str = (m: ActivityEntry["meta"], k: string): string | null => (typeof m?.[k] === "string" ? (m[k] as string) : null);

/** The log is organisation-wide and carries names, not ids: a client's events are the ones under their name. */
export function eventsOf(client: Pick<ClientWithPackage, "name">, log: ActivityEntry[]): ActivityEntry[] {
  const name = client.name.trim().toLowerCase();
  return log.filter((e) => e.clientName?.trim().toLowerCase() === name).sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}

export type HistoryKind = "checkin" | "points" | "class" | "sale" | "refund" | "wallet";

export interface HistoryItem {
  id: string;
  kind: HistoryKind;
  /** English key for what happened. */
  label: string;
  /** What it happened to (a class or plan name from the server), if any. */
  subject: string | null;
  /** Points or EGP, signed as it should read. */
  amount: { value: number; unit: "pts" | "egp" } | null;
  staff: string | null;
  at: string;
}

const SALE: Record<string, string> = { sale_plan: "Plan sold", sale_membership: "Plan sold", sale_package: "Package sold", sale_dropin: "Drop-in", class_collected: "Class paid at desk" };

/** One log entry as a history row; null for entries a client's page doesn't show. */
export function historyItem(e: ActivityEntry, classTitles: Map<string, string>): HistoryItem | null {
  const base = { id: e.id, at: e.at, staff: e.actorName ?? null };
  const title = str(e.meta, "title");
  const classId = str(e.meta, "classId");
  const classTitle = title ?? (classId ? (classTitles.get(classId) ?? null) : null);
  switch (e.type) {
    case "check_in":
      return { ...base, kind: "checkin", label: "Checked in", subject: null, amount: null };
    case "points_earned":
      return { ...base, kind: "points", label: "Earned points", subject: null, amount: e.amount != null ? { value: e.amount, unit: "pts" } : null };
    case "class_booked":
      return { ...base, kind: "class", label: "Booked", subject: classTitle, amount: null };
    case "booking_arrived":
      return { ...base, kind: "class", label: "Arrived", subject: classTitle, amount: null };
    case "booking_no_show":
      return { ...base, kind: "class", label: "No-show", subject: classTitle, amount: null };
    case "refund_desk":
      return { ...base, kind: "refund", label: "Desk refund", subject: null, amount: e.amount != null ? { value: -Math.abs(e.amount), unit: "egp" } : null };
    case "wallet_refund":
      return { ...base, kind: "refund", label: "Refunded to wallet", subject: null, amount: e.amount != null ? { value: e.amount, unit: "egp" } : null };
    case "wallet_credit":
      return { ...base, kind: "wallet", label: "Wallet credit", subject: null, amount: e.amount != null ? { value: e.amount, unit: "egp" } : null };
    default:
      if (SALE[e.type]) return { ...base, kind: "sale", label: SALE[e.type], subject: str(e.meta, "name") ?? title, amount: e.amount != null ? { value: e.amount, unit: "egp" } : null };
      return null;
  }
}

/** class id → title, from the bookings in this client's own events. */
export function classTitleMap(events: ActivityEntry[]): Map<string, string> {
  const m = new Map<string, string>();
  for (const e of events) {
    const id = str(e.meta, "classId");
    const title = str(e.meta, "title");
    if (id && title) m.set(id, title);
  }
  return m;
}

export function historyOf(events: ActivityEntry[]): HistoryItem[] {
  const titles = classTitleMap(events);
  return events.map((e) => historyItem(e, titles)).filter((x): x is HistoryItem => !!x);
}

const dayKey = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Newest first, grouped by calendar day. `day` is YYYY-MM-DD. */
export function groupByDay<T extends { at: string }>(items: T[]): { day: string; items: T[] }[] {
  const out: { day: string; items: T[] }[] = [];
  for (const it of items) {
    const day = dayKey(it.at);
    const last = out[out.length - 1];
    if (last && last.day === day) last.items.push(it);
    else out.push({ day, items: [it] });
  }
  return out;
}

/** "today" / "yesterday" / null, so the screen can say Today or Yesterday instead of a date. */
export function relativeDay(day: string, now = new Date()): "today" | "yesterday" | null {
  if (day === dayKey(now.toISOString())) return "today";
  if (day === dayKey(new Date(now.getTime() - DAY).toISOString())) return "yesterday";
  return null;
}

export type BookingState = "upcoming" | "arrived" | "no-show" | "booked";

export interface BookingItem {
  id: string;
  title: string;
  startsAt: string;
  state: BookingState;
}

/** Class bookings from the log, with how each one turned out. A class's real start time
 * comes from the class list when it's there; otherwise the booking's own time stands in. */
export function bookingsOf(events: ActivityEntry[], classes: GymClass[], now = Date.now()): BookingItem[] {
  const byId = new Map(classes.map((c) => [c.id, c]));
  const outcome = new Map<string, BookingState>();
  for (const e of events) {
    const id = str(e.meta, "classId");
    if (!id) continue;
    if (e.type === "booking_arrived") outcome.set(id, "arrived");
    if (e.type === "booking_no_show") outcome.set(id, "no-show");
  }
  const seen = new Set<string>();
  const out: BookingItem[] = [];
  for (const e of events) {
    if (e.type !== "class_booked") continue;
    const classId = str(e.meta, "classId") ?? e.id;
    if (seen.has(classId)) continue;
    seen.add(classId);
    const cls = byId.get(classId);
    if (cls?.status === "cancelled") continue;
    const startsAt = cls?.startsAt ?? e.at;
    const done = outcome.get(classId);
    out.push({ id: classId, title: cls?.title ?? str(e.meta, "title") ?? "Class booking", startsAt, state: done ?? (Date.parse(startsAt) > now ? "upcoming" : "booked") });
  }
  const up = out.filter((b) => b.state === "upcoming").sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  const past = out.filter((b) => b.state !== "upcoming").sort((a, b) => Date.parse(b.startsAt) - Date.parse(a.startsAt));
  return [...up, ...past];
}

export interface PlanFacts {
  title: string;
  tone: "active" | "expired" | "none";
  /** English key under the big number ("days left"…); the number itself is `big`. */
  big: number | null;
  bigLabel: "days left" | "day left" | "sessions left" | "classes left" | null;
  /** How much is left, 0 to 1, for the bar. */
  left: number | undefined;
  startsAt: string | null;
  endsAt: string | null;
  ending: boolean;
  /** Plan ended or never had one: the plan card is grey. */
  muted: boolean;
}

/** The plan card: what they're on, how much is left and when it started and ends. */
export function planFacts(client: ClientWithPackage, bundleTypes: BundleType[], now = Date.now()): PlanFacts {
  const s = planSummary(client, bundleTypes);
  const g = client.groupPlan ?? null;
  const p = client.currentPackage && client.currentPackage.status === "active" ? client.currentPackage : null;
  const days = (iso: string) => Math.max(0, Math.ceil((Date.parse(iso) - now) / DAY));
  let big: number | null = null;
  let bigLabel: PlanFacts["bigLabel"] = null;
  let startsAt: string | null = null;
  let endsAt: string | null = null;
  if (g) {
    startsAt = g.startsAt;
    endsAt = g.expiresAt;
    if (g.kind === "bundle") {
      big = g.creditsRemaining ?? 0;
      bigLabel = "classes left";
    } else {
      big = days(g.expiresAt);
      bigLabel = big === 1 ? "day left" : "days left";
    }
  } else if (p) {
    big = p.sessionsRemaining;
    bigLabel = "sessions left";
    endsAt = p.expiryDate;
  } else {
    const last = client.lastGroupPlan ?? null;
    if (last) {
      startsAt = last.startsAt;
      endsAt = last.expiresAt;
    } else if (client.currentPackage) endsAt = client.currentPackage.expiryDate;
  }
  return { title: s.title, tone: s.tone, big, bigLabel, left: s.left, startsAt, endsAt, ending: endingSoon(client) !== null, muted: s.tone !== "active" };
}

export type MainAction = "check-in" | "renew" | "sell";

/** The one big button: check in while the plan runs, renew when it has ended or is ending, sell when there never was one. */
export function mainAction(client: ClientWithPackage): MainAction {
  const s = planFacts(client, [], Date.now());
  if (s.tone === "none") return "sell";
  if (s.tone === "expired") return "renew";
  return s.ending ? "renew" : "check-in";
}

export interface SaleFacts {
  paid: number | null;
  at: string;
  by: string | null;
}

/** The latest plan or package sale to this client, for the plan card's Paid / Bought / Sold by rows. */
export function lastSale(events: ActivityEntry[]): SaleFacts | null {
  const e = events.find((x) => x.type === "sale_plan" || x.type === "sale_package" || x.type === "sale_membership");
  return e ? { paid: e.amount, at: e.at, by: e.actorName ?? null } : null;
}

export interface RingFacts {
  /** 0 to 1 of the plan left; undefined draws an empty track. */
  value: number | undefined;
  /** The number in the middle: days, classes or sessions left; null for a plan that has ended or none. */
  text: number | null;
  tone: "primary" | "warning" | "danger" | "none";
}

/** The ring on a client's card on the phone. */
export function ringOf(client: ClientWithPackage): RingFacts {
  const f = planFacts(client, []);
  if (f.tone === "none") return { value: undefined, text: null, tone: "none" };
  if (f.tone === "expired") return { value: 0, text: null, tone: "danger" };
  return { value: f.left, text: f.big, tone: f.ending ? "warning" : "primary" };
}
