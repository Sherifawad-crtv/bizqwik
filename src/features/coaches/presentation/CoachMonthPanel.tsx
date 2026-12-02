import { useState } from "react";
import { useFloatingActions } from "../../../shared/screen/floatingActions";
import { useIsMobile } from "../../../design-system/hooks/useIsMobile";
import { fmt } from "../../../shared/format";
import { daysLogged, sessionsOn, stateLabel, withAddedSessions } from "../domain/payroll";
import { useCoachMonth, useMonthActions } from "./hooks/useCoaches";
import { MoneyHero } from "../../../design-system/components/MoneyHero";
import { LockedBanner } from "./LockedBanner";
import { DayList } from "./DayList";
import { DaySessionsSheet } from "./DaySessionsSheet";
import { AddSessionSheet } from "../../../shared/components/AddSessionSheet";
import { Avatar } from "../../../design-system/components/Avatar";
import { Button } from "../../../design-system/components/Button";
import { Icon } from "../../../design-system/components/Icon";
import { Spinner } from "../../../design-system/components/Spinner";
import { Num } from "../../../design-system/components/Num";
import "./CoachMonthPanel.css";

/** One coach's month: who they are, what they earned, their days, and the actions to settle it. The routed
 * page and the desktop Team screen's detail pane both show this. `embedded` is the pane: no back button, and
 * on a phone the page puts its actions at the bottom (the pane never does). */
export function CoachMonthPanel({ coachId, month, back, embedded = false }: { coachId: string; month: string; back?: { label: string; onClick: () => void }; embedded?: boolean }) {
  const [addOpen, setAddOpen] = useState(false);
  const [dayDate, setDayDate] = useState<string | null>(null);
  const { data, mutate } = useCoachMonth(coachId, month);
  const { settle, reopen, busy: busyAction, error: actionError } = useMonthActions(coachId, month);


  // On a phone this page has no tab bar: its main actions float at the bottom instead.
  const isMobile = useIsMobile();
  const r = data?.row ?? null;
  const floating = !embedded && isMobile && r ? (
    <>
      {r.state === "logging" && (
        <Button size="lg" variant="secondary" className="bq-grow" onClick={() => setAddOpen(true)}>
          + Add on behalf
        </Button>
      )}
      {r.state === "logging" && r.count > 0 && (
        <Button size="lg" className="bq-grow" disabled={busyAction} onClick={settle}>
          Settle month
        </Button>
      )}
      {r.state === "settled" && (
        <Button size="lg" variant="danger" className="bq-grow" disabled={busyAction} onClick={reopen}>
          Reopen
        </Button>
      )}
    </>
  ) : null;
  useFloatingActions(floating);

  if (!data) return <Spinner />;
  if (!data.row) return null;
  const { row, sessions } = data;
  const editable = row.state === "logging";
  const dayGroup = sessionsOn(sessions, dayDate);

  const handleOptimisticAdd = (addedDate: string, qty: number) => {
    mutate((prev) => (prev && withAddedSessions(prev, coachId, month, addedDate, qty, Date.now())) ?? prev ?? { row: null, sessions: [] });
  };

  return (
    <div>
      {!isMobile && back && (
        <button className="bq-coaches-coach-month-panel-back" onClick={back.onClick}>
          <Icon name="chevron-left" size={16} /> {back.label}
        </button>
      )}

      <div className="bq-flex bq-items-center bq-gap-3 bq-mb-4">
        <Avatar name={row.name} size={44} src={row.avatarUrl} />
        <div>
          <div className="bq-coaches-coach-month-panel-name">{row.name}</div>
          <div className="bq-note">{row.tierName ?? "No tier"} · {row.email}</div>
        </div>
      </div>

      <LockedBanner state={row.state} />

      <MoneyHero
        label="MONTH TOTAL · EGP"
        value={<Num value={row.total} />}
        stats={[
          { k: "SESSIONS", v: `${row.count} ${row.count === 1 ? "session" : "sessions"}` },
          { k: "GROUP", v: `${fmt(row.groupTotal)} EGP` },
          { k: "PRIVATE", v: `${fmt(row.privateTotal)} EGP` },
          { k: "STATE", v: stateLabel(row) },
        ]}
      />

      {!isMobile && (
      <div className="bq-flex bq-gap-2 bq-mb-4 bq-wrap">
        {editable && (
          <Button variant="secondary" onClick={() => setAddOpen(true)}>
            + Add session on their behalf
          </Button>
        )}
        {row.state === "logging" && row.count > 0 && (
          <Button disabled={busyAction} onClick={settle}>
            Settle month
          </Button>
        )}
        {row.state === "settled" && (
          <Button variant="danger" disabled={busyAction} onClick={reopen}>
            Reopen
          </Button>
        )}
      </div>
      )}
      {actionError && (
        <div className="bq-rise bq-coaches-coach-month-panel-error">
          {actionError}
        </div>
      )}

      <div className="bq-coaches-coach-month-panel-days">
        <span className="bq-label">DAYS LOGGED</span>
        <span className="bq-coaches-coach-month-panel-days-count">
          {daysLogged(sessions)} {daysLogged(sessions) === 1 ? "DAY" : "DAYS"}
        </span>
      </div>

      <DayList sessions={sessions} rate={row.rate} state={row.state} onOpenDay={(g) => setDayDate(g.date)} emptyHint="This coach hasn't logged a session this month. Sessions they scan in show up here, and you can add one by hand." />

      <DaySessionsSheet
        open={!!dayDate}
        onClose={() => setDayDate(null)}
        coachId={coachId}
        month={month}
        date={dayDate ?? ""}
        sessions={dayGroup}
        rate={row.rate}
        editable={editable}
        onOptimisticAdd={(d) => handleOptimisticAdd(d, 1)}
      />
      <AddSessionSheet
        open={addOpen}
        onClose={() => setAddOpen(false)}
        coachId={coachId}
        coachName={row.name}
        month={month}
        rate={row.rate}
        onOptimisticAdd={handleOptimisticAdd}
      />
    </div>
  );
}
