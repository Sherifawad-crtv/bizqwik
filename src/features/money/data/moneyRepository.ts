import { api, MOCK } from "../../../shared/api/backend";
import { callFn } from "../../../shared/api/core";
import type { PnlRefunds } from "../../../shared/domain/refunds";
import type { PnlWindow } from "../domain/founder";

// Data layer: every server call the money feature makes. These endpoints are
// shared with other features, so they stay in shared/api and are wrapped here.
export const moneyRepository = {
  /** Revenue report for the last `months`; `history` asks for a longer month-by-month tail. */
  revenue: (months: number, history?: number) => api.revenue(months, history),
  paymentsSummary: (months: number, locationId: string | null) => api.paymentsSummary(months, locationId),
  /** The latest activity entries, newest first. */
  activity: (limit: number) => api.activity(limit),
  clients: () => api.clients(),
  /** The coaches' month roll-up for one month ("YYYY-MM"). */
  month: (month: string) => api.month(month),
  currentMonth: MOCK.CURRENT_MONTH,
  /** The P&L window ending at `month`; only its refunds per month are used here. */
  pnlRefunds: (month: string) => callFn<PnlRefunds>(`accounting/pnl?month=${month}`),
  /** The same P&L window with every figure the founder's Overview needs. */
  pnlWindow: (month: string) => callFn<PnlWindow>(`accounting/pnl?month=${month}`),
};
