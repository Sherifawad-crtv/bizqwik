import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../shared/session/auth";
import { useSetHeader } from "../../../shared/screen/header";
import { fmt, monthLabel, monthShort } from "../../../shared/format";
import { dueByMonth, isPartPaid, monthStatus, sumRemaining, sumSessions } from "../domain/payroll";
import { RecordPaymentSheet } from "./PaySheet";
import { CURRENT_MONTH, usePayableYear } from "./hooks/useCoaches";
import { HomeAvatar } from "../../../shared/components/HomeAvatar";
import { MoneyHero } from "../../../design-system/components/MoneyHero";
import { RollupTable, type ListRow } from "./RollupTable";
import { Spinner } from "../../../design-system/components/Spinner";
import { StatePill } from "../../../shared/components/StatePill";
import type { Rollup } from "../../../shared/types";
import { Num } from "../../../design-system/components/Num";
import "./Pay.css";

/** Where this month stands: paid out, still to pay, and still being logged. */
function MonthStatus({ rows }: { rows: Rollup[] }) {
  const parts = monthStatus(rows);
  return (
    <div className="bq-card bq-coaches-pay-month-status">
      <div className="bq-label">THIS MONTH · {monthLabel(CURRENT_MONTH).toUpperCase()}</div>
      <div className="bq-mt-3 bq-flex bq-col bq-gap-2">
        {parts.map((p) => (
          <div className="bq-flex bq-items-center bq-gap-2" key={p.state}>
            <StatePill state={p.state} label={p.label} />
            <span className="bq-note">{p.n} {p.n === 1 ? "coach" : "coaches"}</span>
            <span className="tabular bq-coaches-pay-month-status-amount">{fmt(p.total)} EGP</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Pay() {
  const { profile } = useAuth();
  const navigate = useNavigate();

  const [paying, setPaying] = useState<{ row: Rollup; month: string } | null>(null);
  const [payOpen, setPayOpen] = useState(false);
  const data = usePayableYear();

  useSetHeader({ kicker: "SETTLED · READY", title: "To Pay" }, []);

  if (!profile) return null;
  if (!data) return <Spinner />;

  // Everything settled but not yet paid, in any month of the year. Oldest first.
  const due = dueByMonth(data);
  const dueRows = due.flatMap((m) => m.rows);
  const thisMonth = data.find((m) => m.month === CURRENT_MONTH)?.rows ?? [];

  const listRows = (rows: { month: string; row: Rollup }[]): ListRow[] =>
    rows.map(({ month, row: r }) => ({
      id: `${month}:${r.coachId}`,
      name: r.name,
      avatarUrl: r.avatarUrl,
      title: r.name,
      meta: `${monthShort(month)} · ${r.count} ${r.count === 1 ? "session" : "sessions"}`,
      sub: isPartPaid(r)
        ? `PART PAID · ${fmt(r.paidAmount)} OF ${fmt(r.total)}`
        : `SETTLED ${r.settledAt ? new Date(r.settledAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" }).toUpperCase() : ""}`.trim(),
      state: r.state,
      amount: r.remaining,
      onClick: () => navigate(`/pay/${r.coachId}`, { state: { month, from: "pay" } }),
      // Paying never happens from a stray tap: it opens the payment sheet (amount, date, method) first.
      actions: {
        label: `${r.name} actions`,
        items: [
          { label: "Record payment", icon: "cash", onClick: () => { setPaying({ row: r, month }); setPayOpen(true); } },
          { label: "View breakdown", icon: "chevron-right", onClick: () => navigate(`/pay/${r.coachId}`, { state: { month, from: "pay" } }) },
        ],
      },
    }));

  // Awaiting pay first, then part paid; oldest month first within each.
  const entries = due.flatMap((m) => m.rows.map((row) => ({ month: m.month, row })));
  const groups = [
    { key: "awaiting", label: "AWAITING PAY", entries: entries.filter((e) => !isPartPaid(e.row)) },
    { key: "part", label: "PART PAID", entries: entries.filter((e) => isPartPaid(e.row)) },
  ].filter((g) => g.entries.length > 0);

  return (
    <div>
      <HomeAvatar name={profile.name} avatarUrl={profile.avatarUrl} greeting={`Hi, ${profile.name.split(" ")[0]}`} />

      <MoneyHero
        label="DUE NOW · EGP"
        value={<Num value={sumRemaining(dueRows)} />}
        stats={[
          { k: "PAYEES", v: String(dueRows.length) },
          { k: "SESSIONS", v: String(sumSessions(dueRows)) },
          { k: "MONTHS", v: String(due.length) },
        ]}
      />

      <MonthStatus rows={thisMonth} />

      <div className="bq-coaches-pay-queue-header">
        <span className="bq-h2">Payout queue</span>
        <span className="bq-note">{dueRows.length} due</span>
      </div>

      {groups.length === 0 ? (
        <RollupTable colA="PAYEE" colB="MONTH" rows={[]} empty={{ icon: "topay", title: "Nothing to pay right now", body: "A coach appears here once a head settles their month. Paid months move to History." }} />
      ) : (
        groups.map((g) => (
          <div className="bq-mb-4" key={g.key}>
            <div className="bq-coaches-pay-month-header">
              <span className="bq-label">{g.label}</span>
              <span className="tabular bq-coaches-pay-month-total">{fmt(sumRemaining(g.entries.map((e) => e.row)))} EGP</span>
            </div>
            <RollupTable colA="PAYEE" colB="MONTH" rows={listRows(g.entries)} />
          </div>
        ))
      )}
      <div className="bq-coaches-pay-hint">
        {dueRows.length > 0 ? "Tap a payee to see the full breakdown, or use ⋯ to record a payment." : null}
      </div>
      {/* Stays mounted after it closes so the sheet can slide away. */}
      {paying && <RecordPaymentSheet open={payOpen} row={paying.row} month={paying.month} onClose={() => setPayOpen(false)} />}
    </div>
  );
}
