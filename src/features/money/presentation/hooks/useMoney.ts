import { useAsync } from "../../../../shared/api/useAsync";
import type { ClientWithPackage, RevenueReport } from "../../../../shared/types";
import { netOfRefunds, refundsByMonth, refundWindowEnds } from "../../../../shared/domain/refunds";
import { moneyRepository as repo } from "../../data/moneyRepository";
import { needsYou } from "../../domain/needsYou";
import { atLocation, moneyEntries, ofKind, revenueView, toTransactions, totalOfKind, type MoneyKind } from "../../domain/money";

/** How many activity entries the money screens load. */
export const ACTIVITY_LIMIT = 300;

/** The report with refunds taken off each month, which is the revenue the P&L shows. If the P&L can't be read
 * (a role without access, a failed call) the report comes back as it was, flagged `net: false`, and the screens
 * say "before refunds" instead of "net of refunds". */
async function withRefunds(report: RevenueReport): Promise<{ report: RevenueReport; net: boolean }> {
  try {
    const rows = report.history ?? report.months;
    const windows = await Promise.all(refundWindowEnds(repo.currentMonth, rows.length).map((m) => repo.pnlRefunds(m)));
    return { report: netOfRefunds(report, refundsByMonth(windows)), net: true };
  } catch {
    return { report, net: false };
  }
}

/** The solo owner's money for the last `months`, at one location or all (null). */
export function useMoney(months: number, locationId: string | null, ready: boolean) {
  return useAsync(async () => {
    if (!ready) return null;
    const [raw, pay, act] = await Promise.all([repo.revenue(months), repo.paymentsSummary(months, locationId), repo.activity(ACTIVITY_LIMIT)]);
    const { report: rev, net } = await withRefunds(raw);
    const txns = atLocation(toTransactions(act.activity ?? [], months), locationId);
    return { rev, pay, txns, net };
  }, [months, locationId, ready]);
}

/** The client list, loaded only while a transaction is open. */
export function useClientsWhile(open: boolean) {
  const list = useAsync(() => (open ? repo.clients() : Promise.resolve({ clients: [] as ClientWithPackage[] })), [open]);
  return list.data?.clients ?? [];
}

/** Every money entry in the activity feed, one kind shown, with totals per kind. */
export function useTransactions(kind: MoneyKind) {
  const { data, loading, error } = useAsync(() => repo.activity(ACTIVITY_LIMIT), []);
  const all = moneyEntries(data?.activity ?? []);
  return {
    loading,
    error,
    all,
    shown: ofKind(all, kind),
    totals: { sales: totalOfKind(all, "sales"), refunds: totalOfKind(all, "refunds"), wallet: totalOfKind(all, "wallet") },
  };
}

/** What needs the founder today: coach months to settle or pay, plans ending soon. */
export function useNeedsYou() {
  const here = repo.currentMonth;
  const prior = (() => {
    const [y, m] = here.split("-").map(Number);
    const d = new Date(y, m - 2, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  })();
  return useAsync(async () => {
    const [last, now, clients] = await Promise.all([repo.month(prior), repo.month(here), repo.clients()]);
    return needsYou(last.rows, now.rows, clients.clients, prior);
  }, [here, prior]);
}

/** The revenue overview for a range of `months`, compared with the period before. */
export function useRevenueOverview(months: number) {
  // A window twice as long: its older half is the period before, which the
  // comparisons and the "how much history do we have" note come from.
  return useAsync(async () => {
    const { report, net } = await withRefunds(await repo.revenue(months, 24));
    return revenueView(report, months, net);
  }, [months]);
}
