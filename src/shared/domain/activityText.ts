import type { ActivityEntry } from "../types";
import { egp } from "../format";

// How an activity entry reads: its category, a sentence, an amount, a time.
// Pure functions: no React, no server calls.

export type Cat = "sale" | "refund" | "wallet" | "points" | "class" | "checkin" | "other";

export function catOf(type: string): Cat {
  if (type.startsWith("sale_") || type === "class_collected") return "sale";
  if (type === "refund_desk" || type === "wallet_refund") return "refund";
  if (type.startsWith("wallet_")) return "wallet";
  if (type.startsWith("points")) return "points";
  if (type.startsWith("class")) return "class";
  if (type === "booking_arrived" || type === "booking_no_show") return "class";
  if (type === "check_in") return "checkin";
  return "other";
}

export function metaStr(m: Record<string, unknown> | null, key: string): string | null {
  const v = m?.[key];
  return typeof v === "string" ? v : null;
}

/** A friendly sentence for the feed. `who` is the client's name or a fallback. */
export function describe(e: ActivityEntry): string {
  const who = e.clientName ?? "A member";
  const title = metaStr(e.meta, "title");
  switch (e.type) {
    case "check_in":
      return `${who} checked in`;
    case "class_booked":
      if (metaStr(e.meta, "coverage") === "plan") return `${who} booked ${title ?? "a class"} on their plan`;
      return `${who} booked ${title ?? "a class"}${metaStr(e.meta, "payMethod") === "wallet" ? " (paid from wallet)" : ""}`;
    case "class_cancelled":
      return `${who} cancelled a class booking`;
    case "class_cancelled_by_staff":
      return `Class cancelled — ${title ?? "a class"}`;
    case "points_earned":
      return `${who} earned ${e.amount ?? 0} point${e.amount === 1 ? "" : "s"}`;
    case "sale_package":
      return `${who} bought a package`;
    case "sale_membership":
      return `${who} started a membership`;
    case "sale_dropin":
      return `${who} paid for a drop-in${title ? ` — ${title}` : ""}`;
    case "sale_plan":
      return `${who} bought ${metaStr(e.meta, "name") ?? "a plan"}`;
    case "class_series_created":
      return `New class added — ${title ?? "a class"}`;
    case "class_series_ended":
      return `Class ended — ${title ?? "a class"}`;
    case "refund_desk":
      return `${who} was refunded${metaStr(e.meta, "payMethod") ? ` (${metaStr(e.meta, "payMethod")})` : " at the desk"}`;
    case "class_collected":
      return `${who} paid for a class at the desk`;
    case "wallet_refund":
      return `${who} was refunded to wallet`;
    case "wallet_credit":
      return `${who}'s wallet was credited`;
    case "wallet_reward":
      return `${who} redeemed points for wallet credit`;
    case "wallet_compensation":
      return `${who} was compensated to wallet`;
    case "wallet_expired":
      return `${who}'s wallet credit expired`;
    default:
      return `${who} — ${e.type.replace(/_/g, " ")}`;
  }
}

export function amountLabel(e: ActivityEntry): string | null {
  if (e.amount == null) return null;
  if (e.type.startsWith("points")) return `+${e.amount} pts`;
  const sign = e.type === "wallet_expired" ? "−" : "";
  return `${sign}${egp(Math.abs(e.amount))}`;
}

export function timeLabel(iso: string): string {
  return new Date(iso).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}
