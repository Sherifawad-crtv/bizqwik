import type { ClientWithPackage } from "../../../shared/types";
import { filterClients, LOW_SESSIONS, planFacts, NO_FILTERS, type PlanFacts } from "./clientFilters";

// The founder's roster: the chips, the one status a row shows, and what is listed first. Pure functions.

export type ClientChip = "all" | "active" | "soon" | "low" | "renew" | "none";
export const CHIPS: ClientChip[] = ["all", "active", "soon", "low", "renew", "none"];
export const SOON_DAYS = 7;

export function matchesChip(f: PlanFacts, chip: ClientChip): boolean {
  switch (chip) {
    case "all": return true;
    case "active": return f.state === "active";
    case "soon": return f.state === "active" && f.daysLeft !== null && f.daysLeft <= SOON_DAYS;
    case "low": return f.state === "active" && f.left !== null && f.left <= LOW_SESSIONS;
    case "renew": return f.state === "ended";
    case "none": return f.state === "none";
  }
}

export const isChip = (v: string | null): v is ClientChip => !!v && (CHIPS as string[]).includes(v);

export type StatusKey =
  | { key: "cstatus.active" | "cstatus.renew" | "cstatus.none" | "cstatus.endsToday" }
  | { key: "cstatus.endsIn"; count: number }
  | { key: "cstatus.low"; count: number };
export type StatusTone = "paid" | "primary" | "danger" | "neutral";

/** The one status a row carries: needs renewal (red), ending soon or low (violet), active (green), no plan (grey). */
export function statusOf(f: PlanFacts): StatusKey & { tone: StatusTone } {
  if (f.state === "ended") return { key: "cstatus.renew", tone: "danger" };
  if (f.state === "none") return { key: "cstatus.none", tone: "neutral" };
  if (f.daysLeft !== null && f.daysLeft <= SOON_DAYS) return f.daysLeft <= 0 ? { key: "cstatus.endsToday", tone: "primary" } : { key: "cstatus.endsIn", count: f.daysLeft, tone: "primary" };
  if (f.left !== null && f.left <= LOW_SESSIONS) return { key: "cstatus.low", count: f.left, tone: "primary" };
  return { key: "cstatus.active", tone: "paid" };
}

export interface FounderRow {
  client: ClientWithPackage;
  facts: PlanFacts;
  status: ReturnType<typeof statusOf>;
  /** What the client paid for their current PT package (the one value the roster has). */
  value: number | null;
}

/** The listed clients: search, then the chip, needing-attention first. */
export function founderRows(clients: ClientWithPackage[], q: string, chip: ClientChip, now: number = Date.now()): FounderRow[] {
  return filterClients(clients, { ...NO_FILTERS, q, sort: "attention" }, now)
    .map((client) => ({ client, facts: planFacts(client, now) }))
    .filter((r) => matchesChip(r.facts, chip))
    .map((r) => ({ ...r, status: statusOf(r.facts), value: r.client.currentPackage?.priceAtSale ?? null }));
}

export function chipCounts(clients: ClientWithPackage[], now: number = Date.now()): Record<ClientChip, number> {
  const facts = clients.map((c) => planFacts(c, now));
  return Object.fromEntries(CHIPS.map((c) => [c, facts.filter((f) => matchesChip(f, c)).length])) as Record<ClientChip, number>;
}
