import { useAsync } from "../../../../shared/api/useAsync";
import { refundWindowEnds } from "../../../../shared/domain/refunds";
import { moneyRepository as repo } from "../../data/moneyRepository";
import { founderView, mergeWindows } from "../../domain/founder";

/** The founder's overview for the last `months`: profit and loss month by month (24 months back, so the
 * period before can be compared) plus the sales breakdowns for the range. */
export function useFounderOverview(months: number) {
  return useAsync(async () => {
    const [report, ...windows] = await Promise.all([repo.revenue(months), ...refundWindowEnds(repo.currentMonth, 24).map((m) => repo.pnlWindow(m))]);
    return founderView(mergeWindows(windows, repo.currentMonth), report, months);
  }, [months]);
}
