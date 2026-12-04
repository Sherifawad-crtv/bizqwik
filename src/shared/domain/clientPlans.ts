import type { BundleType, ClientWithPackage, GroupPlan, PackageInstance } from "../types";
import { dateLabel } from "../format";

// The ONE place that decides what a client currently holds. A client can hold
// one group plan (membership / class monthly / class pack) and a PT package at
// the same time; every screen (front desk, department head, filters, pills)
// reads them through here so they can never disagree.
//
// Status is derived from the dates and the sessions left, never taken from the
// stored `status` alone: a plan whose end date has passed is "ended" even if
// the server hasn't flipped it yet.

const DAY = 86400000;
const cairo = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" });

/** yyyy-mm-dd on the Cairo calendar (the gym's day). */
export const cairoDate = (ms: number): string => cairo.format(new Date(ms));
/** Whole days between two yyyy-mm-dd dates (b − a). */
export const daysBetween = (a: string, b: string): number => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY);

/** "Tue, Nov 30 2027". The year is shown whenever it isn't the current one, so a plan that ends next
 * year can't be read as ending on the same day this year. */
export function planDateLabel(dateIso: string, nowMs: number = Date.now()): string {
  const year = dateIso.slice(0, 4);
  return year === cairoDate(nowMs).slice(0, 4) ? dateLabel(dateIso) : `${dateLabel(dateIso)} ${year}`;
}

export type PlanState = "active" | "ended" | "used";

export interface HeldPlan {
  kind: "group" | "pt";
  name: string;
  /** active = running; used = every session spent; ended = past its end date. */
  state: PlanState;
  /** Last day, on the Cairo calendar. */
  endsOn: string;
  /** Sessions / classes left, for a class pack or PT package. */
  left: number | null;
  total: number | null;
  frozenUntil: string | null;
  group?: GroupPlan;
  pkg?: PackageInstance;
}

export interface ClientPlans {
  group: HeldPlan | null;
  pt: HeldPlan | null;
  /** The plan that speaks for the client: a running group plan, else a running PT package, else whichever ended last. */
  primary: HeldPlan | null;
  /** active when anything runs; ended when something was held but nothing runs; none otherwise. */
  state: "active" | "ended" | "none";
}

const groupState = (g: GroupPlan, nowMs: number): PlanState => {
  if (g.kind === "bundle" && (g.creditsRemaining ?? 0) <= 0) return "used";
  if (g.status !== "active") return "ended";
  return Date.parse(g.expiresAt) > nowMs ? "active" : "ended";
};

const packageState = (p: PackageInstance, nowMs: number): PlanState => {
  if (p.status === "exhausted" || p.sessionsRemaining <= 0) return "used";
  if (p.status !== "active") return "ended";
  return p.expiryDate.slice(0, 10) >= cairoDate(nowMs) ? "active" : "ended";
};

/** A PT package's display name: its catalogue name when known, else a generic one. */
export const packageName = (p: PackageInstance, bundleTypes: BundleType[] = []): string => bundleTypes.find((b) => b.id === p.bundleTypeId)?.name ?? "PT package";

export function clientPlans(client: ClientWithPackage, bundleTypes: BundleType[] = [], nowMs: number = Date.now()): ClientPlans {
  const g = client.groupPlan ?? client.lastGroupPlan ?? null;
  const p = client.currentPackage ?? null;
  const group: HeldPlan | null = g && {
    kind: "group", name: g.name, state: groupState(g, nowMs), endsOn: cairoDate(Date.parse(g.expiresAt)),
    left: g.kind === "bundle" ? (g.creditsRemaining ?? 0) : null, total: g.kind === "bundle" ? g.creditsTotal : null,
    frozenUntil: g.frozenUntil && Date.parse(g.frozenUntil) > nowMs ? g.frozenUntil : null, group: g,
  };
  const pt: HeldPlan | null = p && {
    kind: "pt", name: packageName(p, bundleTypes), state: packageState(p, nowMs), endsOn: p.expiryDate.slice(0, 10),
    left: p.sessionsRemaining, total: p.sessionsIncluded, frozenUntil: null, pkg: p,
  };
  const held = [group, pt].filter((x): x is HeldPlan => !!x);
  const running = held.find((h) => h.state === "active");
  // Nothing running: the one that ended last (a tie goes to the group plan, which is listed first).
  const primary = running ?? held.reduce<HeldPlan | null>((best, h) => (!best || h.endsOn > best.endsOn ? h : best), null);
  return { group, pt, primary, state: running ? "active" : held.length > 0 ? "ended" : "none" };
}

/** What one held plan says about itself, in the words every screen uses. */
export function planDetail(h: HeldPlan, nowMs: number = Date.now()): string {
  const until = planDateLabel(h.endsOn, nowMs);
  if (h.state === "used") return "All sessions used";
  if (h.state === "ended") return `Ended ${until}`;
  if (h.frozenUntil) return `Frozen until ${planDateLabel(h.frozenUntil.slice(0, 10), nowMs)} · restarts by itself`;
  if (h.kind === "pt") return `${h.left} of ${h.total} sessions left`;
  if (h.group?.kind === "bundle") return `${h.left} of ${h.total} classes left · until ${until}`;
  return `Until ${until}`;
}

/** What is worth saying about the client's plans besides the main plan's name: its own detail, then the
 * other plan if they hold both. "Until Tue, Nov 30 2027 · PT: 8 of 12 sessions left". */
export function planNote(plans: ClientPlans, nowMs: number = Date.now()): string {
  const { primary, group, pt } = plans;
  if (!primary) return "Nothing active";
  const other = primary === group ? pt : group;
  const first = planDetail(primary, nowMs);
  return other ? `${first} · ${other.kind === "pt" ? "PT" : other.name}: ${planDetail(other, nowMs)}` : first;
}

/** The whole picture on one line: "Annual Gym Access · Until Tue, Nov 30 2027 · PT: 8 of 12 sessions left". */
export function planLine(plans: ClientPlans, nowMs: number = Date.now()): string {
  return plans.primary ? `${plans.primary.name} · ${planNote(plans, nowMs)}` : "No plan";
}
