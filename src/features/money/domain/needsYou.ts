import type { ClientWithPackage, Rollup } from "../../../shared/types";
import { endingSoon } from "../../../shared/domain/deskStatus";

/** One thing the founder has to act on today. */
export interface NeedsYouItem {
  key: "settle" | "pay" | "plans-ending";
  count: number;
  /** Where tapping it goes. */
  to: string;
}

/** What needs the founder today, only the rows that are not zero.
 * - last month's coach months that were never settled (still logging) and
 * - coach months settled but not yet paid (this month and last),
 * - running plans that end within a week.
 * "Payments to approve" is not here: the backend lets only a solo owner approve them. */
export function needsYou(lastMonth: Pick<Rollup, "state">[], thisMonth: Pick<Rollup, "state">[], clients: ClientWithPackage[], lastMonthKey?: string): NeedsYouItem[] {
  const toSettle = lastMonth.filter((r) => r.state === "logging").length;
  const toPay = [...lastMonth, ...thisMonth].filter((r) => r.state === "settled").length;
  const ending = clients.filter((c) => endingSoon(c) !== null).length;
  const items: NeedsYouItem[] = [
    { key: "settle", count: toSettle, to: lastMonthKey ? `/coaches?month=${lastMonthKey}` : "/coaches" },
    { key: "pay", count: toPay, to: "/coaches" },
    { key: "plans-ending", count: ending, to: "/clients?filter=soon" },
  ];
  return items.filter((i) => i.count > 0);
}
