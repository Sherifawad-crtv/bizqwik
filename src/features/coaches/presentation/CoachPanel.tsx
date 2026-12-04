import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Avatar } from "../../../design-system/components/Avatar";
import { Button } from "../../../design-system/components/Button";
import { Spinner } from "../../../design-system/components/Spinner";
import { Num } from "../../../design-system/components/Num";
import { AddSessionSheet } from "../../../shared/components/AddSessionSheet";
import { fmt } from "../../../shared/format";
import { useT } from "../../../shared/i18n/i18n";
import { Name } from "../../../shared/i18n/Name";
import { daysLogged, withAddedSessions } from "../domain/payroll";
import { badgeOf } from "../domain/team";
import { useCoachMonth } from "./hooks/useCoaches";
import { CoachMonthActions } from "./CoachMonthActions";
import { MonthBadge } from "./MonthBadge";
import "./CoachPanel.css";

/** One coach's month at a glance: the total, group and private split, days logged, and the actions that
 * move the month along. It is the bottom sheet on a phone and the panel beside the table on a desktop. */
export function CoachPanel({ coachId, month }: { coachId: string; month: string }) {
  const { t, egp } = useT();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const { data, mutate } = useCoachMonth(coachId, month);
  if (!data) return <Spinner />;
  const { row, sessions } = data;
  if (!row) return null;
  const days = daysLogged(sessions);

  return (
    <div className="bq-coaches-panel" data-testid="coach-panel">
      <div className="bq-coaches-panel-who">
        <Avatar name={row.name} size={48} src={row.avatarUrl} />
        <div className="bq-grow bq-min-w-0">
          <div className="bq-text-title-2"><Name>{row.name}</Name></div>
          <div className="bq-note">{row.tierName ?? t("team.noTier")}</div>
        </div>
        <MonthBadge badge={badgeOf(row)} />
      </div>

      <div className="bq-coaches-panel-total">
        <span className="bq-label">{t("team.sheet.total")} · {t("unit.egp")}</span>
        <span className="bq-stat-lg"><Num value={row.total} /></span>
      </div>

      <div className="bq-coaches-panel-split">
        <div className="bq-coaches-panel-cell">
          <span className="bq-label">{t("team.sheet.group")}</span>
          <b className="tabular">{egp(row.groupTotal)}</b>
          <span className="bq-note">{t("common.sessions", { count: row.count })}</span>
        </div>
        <div className="bq-coaches-panel-cell">
          <span className="bq-label">{t("team.sheet.private")}</span>
          <b className="tabular">{egp(row.privateTotal)}</b>
        </div>
        <div className="bq-coaches-panel-cell">
          <span className="bq-label">{t("team.sheet.days")}</span>
          <b className="tabular">{fmt(days)}</b>
        </div>
      </div>

      <CoachMonthActions row={row} month={month} onAdd={() => setAdding(true)} />
      <Button fullWidth variant="quiet" onClick={() => navigate(`/coaches/${coachId}?month=${month}`)}>{t("team.sheet.profile")}</Button>

      <AddSessionSheet
        open={adding}
        onClose={() => setAdding(false)}
        coachId={coachId}
        coachName={row.name}
        month={month}
        rate={row.rate}
        onOptimisticAdd={(date, qty) => mutate((prev) => (prev && withAddedSessions(prev, coachId, month, date, qty, Date.now())) ?? prev ?? { row: null, sessions: [] })}
      />
    </div>
  );
}
