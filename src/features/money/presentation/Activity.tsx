import { EmptyState } from "../../../design-system/components/EmptyState";
import { useSticky } from "../../../design-system/hooks/useSticky";
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { asActivityShow } from "../../../shared/domain/activityFilter";
import { useAuth } from "../../../shared/session/auth";
import { useSetHeader } from "../../../shared/screen/header";
import { egp } from "../../../shared/format";
import { InlineSpinner } from "../../../design-system/components/Spinner";
import { Segmented } from "../../../design-system/components/Segmented";
import { useBackAction } from "../../../shared/screen/floatingActions";
import { useIsMobile } from "../../../design-system/hooks/useIsMobile";
import { ActivityPanel, ActivityTable, Feed } from "../../../shared/components/ActivityPanel";
import { KpiTile } from "../../../design-system/components/KpiTile";
import type { ActivityEntry } from "../../../shared/types";
import { groupByDay, type MoneyKind } from "../domain/money";
import { TransactionSheet } from "./TransactionSheet";
import { ACTIVITY_LIMIT, useTransactions } from "./hooks/useMoney";
import "./Activity.css";


export function Activity() {
  const { profile, orgMode } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const solo = profile?.role === "dept_head" && orgMode === "solo";
  useSetHeader({ kicker: profile?.role === "front_desk" ? "FRONT DESK" : solo ? "SESSIONS" : "HISTORY", title: "Activity" }, [profile?.role, solo]);
  // The desk and a solo owner come from their home screen; a team owner from History.
  const fromHome = profile?.role === "front_desk" || (profile?.role === "dept_head" && orgMode === "solo");
  const back = fromHome ? "/" : "/history";
  useBackAction(() => navigate(back));
  const isMobile = useIsMobile();

  return (
    <div>
      {isMobile && <div className="bq-money-activity-heading">Activity</div>}
      <ActivityPanel show={asActivityShow(params.get("show"))} onClearShow={() => setParams({}, { replace: true })} />
    </div>
  );
}

/** Every transaction on the money side, newest first, with what it adds up to. */
export function Transactions() {
  useSetHeader({ kicker: "MONEY", title: "Transactions" }, []);
  const [kind, setKind] = useSticky<MoneyKind>("moneyKind", "all", { valid: (v) => ["all","sales","refunds","wallet"].includes(v) });
  const { loading, error, all, shown, totals } = useTransactions(kind);
  const [open, setOpen] = useState<ActivityEntry | null>(null);
  const isMobile = useIsMobile();

  return (
    <div>
      <div className="bq-money-activity-totals">
        {(
          [
            ["SALES", totals.sales, "Cash, card and wallet sales", "cash"],
            ["REFUNDS", totals.refunds, "Given back to clients", "history"],
            ["WALLET CHANGES", totals.wallet, "Credits, rewards, expiries", "wallet"],
          ] as const
        ).map(([label, value, hint, icon]) => (
          <KpiTile key={label} label={label} value={egp(value)} sub={hint} icon={icon} />
        ))}
      </div>
      <div className="bq-flex bq-justify-center bq-mb-4">
        <Segmented
          value={kind}
          onChange={setKind}
          options={[
            { value: "all", label: "ALL" },
            { value: "sales", label: "SALES" },
            { value: "refunds", label: "REFUNDS" },
            { value: "wallet", label: "WALLET" },
          ]}
        />
      </div>
      {loading && <InlineSpinner />}
      {error && <div  className="bq-error bq-rise">{error}</div>}
      {!loading && shown.length === 0 && <EmptyState icon="history" title="No transactions yet" body="Sales, refunds and wallet changes are listed here, newest first, as they happen." />}
      {/* A phone reads it by day; a desk reads it as a table, one row per transaction. */}
      {isMobile
        ? groupByDay(shown).map((g) => (
            <div className="bq-mb-4" key={g.key}>
              <div className="bq-label bq-money-activity-day">{g.label.toUpperCase()}</div>
              <Feed entries={g.entries} onPick={setOpen} />
            </div>
          ))
        : shown.length > 0 && <ActivityTable entries={shown} variant="feed" onPick={setOpen} />}
      {all.length >= ACTIVITY_LIMIT && <div className="bq-money-activity-limit-note">Showing the latest {ACTIVITY_LIMIT} transactions.</div>}
      <TransactionSheet entry={open} onClose={() => setOpen(null)} />
    </div>
  );
}
