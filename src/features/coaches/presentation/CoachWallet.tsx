import { useState } from "react";
import { useAuth } from "../../../shared/session/auth";
import { useSetHeader } from "../../../shared/screen/header";
import { useOwnMonth } from "../../../shared/session/ownMonth";
import { useIsMobile } from "../../../design-system/hooks/useIsMobile";
import { isHead } from "../../../shared/types";
import { fmt, monthLabel } from "../../../shared/format";
import { StatePill } from "../../../shared/components/StatePill";
import { HomeAvatar } from "../../../shared/components/HomeAvatar";
import { MoneyHero } from "../../../design-system/components/MoneyHero";
import { LockedBanner } from "./LockedBanner";
import { DayList } from "./DayList";
import { DaySessionsSheet } from "./DaySessionsSheet";
import { AddSessionSheet } from "../../../shared/components/AddSessionSheet";
import { Button } from "../../../design-system/components/Button";
import { ScanFlow } from "../../../shared/components/ScanFlow";
import { Spinner } from "../../../design-system/components/Spinner";
import { Num } from "../../../design-system/components/Num";
import { daysLogged, sessionsOn, withAddedSessions } from "../domain/payroll";
import { useCoachMonth, useMonthActions } from "./hooks/useCoaches";
import "./CoachWallet.css";

export function CoachWallet() {
  const { profile } = useAuth();
  const { month } = useOwnMonth();
  const isMobile = useIsMobile();
  const [addOpen, setAddOpen] = useState(false);
  const [dayDate, setDayDate] = useState<string | null>(null);
  // The title was left over from the last screen (it read "Clients" on desktop).
  useSetHeader({ kicker: "COACH", title: "My month" }, []);
  const { data, mutate } = useCoachMonth(profile?.id ?? null, month);
  const { settle, reopen, busy: busyAction, error: actionError } = useMonthActions(profile?.id ?? "", month);

  if (!profile) return null;
  if (!data) return <Spinner />;
  if (!data.row) return null;
  const { row, sessions } = data;
  const editable = row.state === "logging";
  const dayGroup = sessionsOn(sessions, dayDate);

  const handleOptimisticAdd = (addedDate: string, qty: number) => {
    mutate((prev) => (prev && withAddedSessions(prev, profile.id, month, addedDate, qty, Date.now())) ?? prev);
  };

  return (
    <div>
      <HomeAvatar name={profile.name} avatarUrl={profile.avatarUrl} greeting={`Hi, ${profile.name.split(" ")[0]}`} />

      <LockedBanner state={row.state} />

      <div className="bq-coaches-coach-wallet-month">
        <span className="bq-h2">{monthLabel(month)}</span>
        {/* The month's state in a coach's words: Open until a head settles it, then Settled, then Paid. */}
        <StatePill state={row.state} label={row.state === "logging" ? "Open" : undefined} />
      </div>

      <MoneyHero
        label="THIS MONTH · EGP"
        value={<Num value={row.total} />}
        stats={[
          { k: "SESSIONS", v: `${row.count} ${row.count === 1 ? "session" : "sessions"}` },
          { k: "GROUP", v: `${fmt(row.groupTotal)} EGP` },
          { k: "PRIVATE", v: `${fmt(row.privateTotal)} EGP` },
        ]}
      />
      <div className="bq-note bq-coaches-coach-wallet-rate">
        {row.tierName ?? "No tier"} · {fmt(row.rate)} EGP per session
      </div>

      {((editable && !isMobile) || isHead(profile.role)) && (
        <div className="bq-flex bq-gap-2 bq-mb-4 bq-wrap">
          {isHead(profile.role) && row.state === "logging" && row.count > 0 && (
            <Button variant="secondary" disabled={busyAction} onClick={settle}>
              Settle my month
            </Button>
          )}
          {isHead(profile.role) && row.state === "settled" && (
            <Button variant="danger" disabled={busyAction} onClick={reopen}>
              Reopen
            </Button>
          )}
          {editable && !isMobile && isHead(profile.role) && (
            <Button onClick={() => setAddOpen(true)}>+ Add session</Button>
          )}
          {editable && !isMobile && (
            <ScanFlow trigger={(open, busy) => <Button variant={isHead(profile.role) ? "secondary" : "primary"} disabled={busy} onClick={open}>Log a session</Button>} />
          )}
        </div>
      )}
      {actionError && (
        <div className="bq-rise bq-coaches-coach-wallet-error">
          {actionError}
        </div>
      )}

      <div className="bq-coaches-coach-wallet-days">
        <span className="bq-label">DAYS LOGGED</span>
        <span className="bq-coaches-coach-wallet-days-count">
          {daysLogged(sessions)} {daysLogged(sessions) === 1 ? "DAY" : "DAYS"}
        </span>
      </div>

      <DayList
        sessions={sessions}
        rate={row.rate}
        state={row.state}
        onOpenDay={(g) => setDayDate(g.date)}
        emptyHint={editable ? "Tap + and scan the coaches' room QR when you arrive to log your first session." : "No sessions were logged this month."}
      />

      <div className="bq-coaches-coach-wallet-note">
        {editable
          ? profile.role === "coach"
            ? "Log attendance by scanning the coaches' room QR. Open a day, then use ⋯ to remove a mistake."
            : "You can change this month until a head settles it. Open a day to adjust it."
          : `This month is ${row.state === "paid" ? "paid" : "settled"}. Contact a head to change anything.`}
      </div>

      <DaySessionsSheet
        open={!!dayDate}
        onClose={() => setDayDate(null)}
        coachId={profile.id}
        month={month}
        date={dayDate ?? ""}
        sessions={dayGroup}
        rate={row.rate}
        editable={editable}
        scanOnly={profile.role === "coach"}
        onOptimisticAdd={(d) => handleOptimisticAdd(d, 1)}
      />
      <AddSessionSheet
        open={addOpen}
        onClose={() => setAddOpen(false)}
        coachId={profile.id}
        month={month}
        rate={row.rate}
        onOptimisticAdd={handleOptimisticAdd}
      />
    </div>
  );
}
