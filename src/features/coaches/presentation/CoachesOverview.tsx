import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSetHeader } from "../../../shared/screen/header";
import { MoneyHero } from "../../../design-system/components/MoneyHero";
import { RollupTable, type ListRow } from "./RollupTable";
import { Spinner } from "../../../design-system/components/Spinner";
import { useAuth } from "../../../shared/session/auth";
import { Icon } from "../../../design-system/components/Icon";
import { InviteFlow } from "../../../shared/components/InviteFlow";
import { Num } from "../../../design-system/components/Num";
import { stillLogging, sumSessions, sumTotal } from "../domain/payroll";
import { CURRENT_MONTH, useTeamMonth } from "./hooks/useCoaches";
import { CoachMonthPanel } from "./CoachMonthPanel";
import { EmptyState } from "../../../design-system/components/EmptyState";
import { useIsWide } from "../../../design-system/hooks/useIsWide";
import { useIsMobile } from "../../../design-system/hooks/useIsMobile";
import "./CoachesOverview.css";

export function CoachesOverview() {
  const month = CURRENT_MONTH;
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [inviting, setInviting] = useState(false);
  // A wide window shows the roster on the left and the picked coach's month beside it; narrower ones open the coach's page.
  const wide = useIsWide();
  const mobile = useIsMobile();
  const split = wide && !mobile;
  const [picked, setPicked] = useState<string | null>(null);

  const rows = useTeamMonth(month);

  useSetHeader({ kicker: "CALISTHENICS DEPT", title: "Team" }, []);

  if (!rows) return <Spinner />;

  const rowItems: ListRow[] = rows.map((r) => ({
    id: r.coachId,
    name: r.name,
    avatarUrl: r.avatarUrl,
    title: r.name,
    meta: `${r.count} ${r.count === 1 ? "session" : "sessions"} · ${r.tierName ?? "No tier"}`,
    sub: r.state === "paid" && r.paidAt ? `PAID` : r.state === "settled" ? "AWAITING PAY" : "IN PROGRESS",
    state: r.state,
    amount: r.total,
    onClick: () => (split ? setPicked(r.coachId) : navigate(`/coaches/${r.coachId}`, { state: { month, from: "team" } })),
  }));

  return (
    <div>
      <MoneyHero
        label="MONTH TOTAL · EGP"
        value={<Num value={sumTotal(rows)} />}
        stats={[
          { k: "COACHES", v: String(rows.length) },
          { k: "SESSIONS", v: String(sumSessions(rows)) },
          { k: "STILL LOGGING", v: String(stillLogging(rows)) },
        ]}
      />
      {profile?.role === "dept_head" && (
        <button
          onClick={() => navigate("/manage")}
          className="bq-card bq-coaches-overview-team-link"
        >
          <span className="bq-coaches-overview-team-icon">
            <Icon name="settings" size={20} />
          </span>
          <span className="bq-grow">
            <span className="bq-coaches-overview-team-title">Team & tiers</span>
            <span className="bq-coaches-overview-team-meta">Pay tiers, staff invites and people</span>
          </span>
          <Icon name="chevron-right" size={18} />
        </button>
      )}
      <div className={split ? "bq-coaches-overview-split" : undefined}>
        <div className="bq-coaches-overview-master">
      <div className="bq-coaches-overview-roster-header">
        <span className="bq-h2">Roster</span>
        <span className="bq-meta">{rows.length} coaches</span>
      </div>
      <RollupTable
        list={split}
        selectedId={split ? picked : null}
        colA="COACH"
        colB="ACTIVITY"
        rows={rowItems}
        empty={
          profile?.role === "dept_head"
            ? { title: "No coaches on the team yet", body: "Invite coaches and head coaches by email. They show up here, with their sessions and pay, once they sign up.", action: { label: "Invite someone", onClick: () => setInviting(true) } }
            : { title: "No coaches on the team yet", body: "The department head invites coaches. They show up here once they sign up." }
        }
      />
      <div className="bq-coaches-overview-hint">
        {rows.length > 0 ? "Tap a coach to review their sessions and settle the month." : null}
      </div>
        </div>
        {split && (
          <aside className="bq-coaches-overview-detail" aria-label="Coach month">
            {picked ? <CoachMonthPanel key={picked} coachId={picked} month={month} embedded /> : <EmptyState bare icon="coaches" title="No coach selected" body="Pick a coach from the roster to review their sessions and settle the month." />}
          </aside>
        )}
      </div>
      <InviteFlow open={inviting} onClose={() => setInviting(false)} />
    </div>
  );
}
