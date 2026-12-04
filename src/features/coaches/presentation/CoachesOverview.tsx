import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useSetHeader } from "../../../shared/screen/header";
import { Avatar } from "../../../design-system/components/Avatar";
import { Card } from "../../../design-system/components/Card";
import { EmptyState } from "../../../design-system/components/EmptyState";
import { Icon } from "../../../design-system/components/Icon";
import { MonthSwitcher } from "../../../design-system/components/MonthSwitcher";
import { Num } from "../../../design-system/components/Num";
import { Sheet } from "../../../design-system/components/Sheet";
import { Spinner } from "../../../design-system/components/Spinner";
import { useIsMobile } from "../../../design-system/hooks/useIsMobile";
import { useAuth } from "../../../shared/session/auth";
import { useLatch } from "../../../shared/hooks/useLatch";
import { InviteFlow } from "../../../shared/components/InviteFlow";
import { fmt, monthLabel } from "../../../shared/format";
import { useT } from "../../../shared/i18n/i18n";
import { Name } from "../../../shared/i18n/Name";
import type { Rollup } from "../../../shared/types";
import { stillLogging, sumSessions, sumTotal } from "../domain/payroll";
import { badgeOf, earlierUnsettled, groupRoster, stepMonth } from "../domain/team";
import { CURRENT_MONTH, useTeamMonth, useYear } from "./hooks/useCoaches";
import { CoachPanel } from "./CoachPanel";
import { MonthBadge } from "./MonthBadge";
import "./CoachesOverview.css";

/** Team: how the month is going for every coach, who is still logging and who is waiting to be paid. A phone
 * opens a coach in a bottom sheet; a desktop shows the table with the selected coach's panel beside it. */
export function CoachesOverview() {
  const { t, egp } = useT();
  const { profile } = useAuth();
  const navigate = useNavigate();
  const desktop = !useIsMobile();
  const [params, setParams] = useSearchParams();
  const asked = params.get("month");
  const month = asked && /^\d{4}-\d{2}$/.test(asked) && asked <= CURRENT_MONTH ? asked : CURRENT_MONTH;
  const setMonth = (m: string) => setParams(m === CURRENT_MONTH ? {} : { month: m }, { replace: true });
  const [picked, setPicked] = useState<string | null>(null);
  const [inviting, setInviting] = useState(false);
  const sheetPicked = useLatch(picked);

  const rows = useTeamMonth(month);
  const year = useYear();
  useSetHeader({ kicker: t("team.kicker"), title: t("team.title") }, [t]);

  if (!rows) return <Spinner />;
  const { logging, settled } = groupRoster(rows);
  const earlier = year ? earlierUnsettled(year, CURRENT_MONTH).filter((m) => m !== month) : [];
  const isFounder = profile?.role === "dept_head";
  // On a desktop the first coach is open by default, so the panel is never an empty box.
  const selected = picked ?? (desktop ? (logging[0] ?? settled[0])?.coachId ?? null : null);

  const roster = (title: string, list: Rollup[], testId: string) =>
    list.length > 0 && (
      <section className="bq-coaches-team-group" data-testid={testId}>
        <div className="bq-coaches-team-group-title">
          <span>{title}</span>
          <span className="bq-coaches-team-group-count tabular">{fmt(list.length)}</span>
        </div>
        <Card pad="none" clip className="bq-coaches-team-list">
          {list.map((r) => (
            <button key={r.coachId} type="button" className="bq-plain bq-scale bq-coaches-team-row" data-selected={desktop && selected === r.coachId ? "" : undefined} data-testid="coach-row" onClick={() => setPicked(r.coachId)}>
              <span className="bq-coaches-team-avatar"><Avatar name={r.name} size={40} src={r.avatarUrl} /></span>
              <span className="bq-coaches-team-name"><Name>{r.name}</Name></span>
              <span className="bq-coaches-team-meta">{t("team.row.meta", { sessions: t("common.sessions", { count: r.count }), tier: r.tierName ?? t("team.noTier") })}</span>
              <span className="bq-coaches-team-sessions tabular">{fmt(r.count)}</span>
              <span className="bq-coaches-team-badge"><MonthBadge badge={badgeOf(r)} /></span>
              <span className="bq-coaches-team-amount tabular">{egp(r.total)}</span>
            </button>
          ))}
        </Card>
      </section>
    );

  return (
    <div className="bq-coaches-team">
      <div className="bq-coaches-team-top">
        <h1 className="bq-text-large-title bq-coaches-team-title">{t("team.title")}</h1>
        <MonthSwitcher
          label={monthLabel(month)}
          prevLabel={t("common.prevMonth")}
          nextLabel={t("common.nextMonth")}
          onPrev={() => setMonth(stepMonth(month, -1))}
          onNext={() => setMonth(stepMonth(month, 1))}
          canNext={month < CURRENT_MONTH}
        />
      </div>

      <div className="bq-coaches-team-layout">
        <div className="bq-coaches-team-main">
          <Card className="bq-coaches-team-summary" data-testid="team-summary">
            <div className="bq-coaches-team-summary-total">
              <span className="bq-label">{t("team.summary.total")} · {t("unit.egp")}</span>
              <span className="bq-stat-xl"><Num value={sumTotal(rows)} /></span>
            </div>
            <div className="bq-coaches-team-summary-stats">
              <div><span className="bq-label">{t("team.summary.coaches")}</span><b className="tabular">{fmt(rows.length)}</b></div>
              <div><span className="bq-label">{t("team.summary.sessions")}</span><b className="tabular">{fmt(sumSessions(rows))}</b></div>
              <div><span className="bq-label">{t("team.summary.logging")}</span><b className="tabular">{fmt(stillLogging(rows))}</b></div>
            </div>
          </Card>

          {earlier.length > 0 && (
            <button type="button" className="bq-plain bq-scale bq-coaches-team-banner" data-testid="earlier-banner" onClick={() => setMonth(earlier[0])}>
              <span className="bq-grow">
                <b>{t("team.banner.title", { count: earlier.length })}</b>
                <span className="bq-coaches-team-banner-action">{t("team.banner.action", { month: monthLabel(earlier[0]) })}</span>
              </span>
              <span className="bq-coaches-team-chevron"><Icon name="chevron-right" size={18} /></span>
            </button>
          )}

          {rows.length === 0 ? (
            <EmptyState
              icon="coaches"
              title={t("team.empty.title")}
              body={t("team.empty.body")}
              action={isFounder ? { label: t("team.empty.action"), onClick: () => setInviting(true) } : undefined}
            />
          ) : (
            <>
              <div className="bq-coaches-team-head" aria-hidden>
                <span>{t("team.col.coach")}</span><span>{t("team.col.sessions")}</span><span>{t("team.col.status")}</span><span>{t("team.col.total")}</span>
              </div>
              {roster(t("team.group.logging"), logging, "group-logging")}
              {roster(t("team.group.settled"), settled, "group-settled")}
            </>
          )}

          {isFounder && (
            <button type="button" className="bq-scale bq-card bq-coaches-team-link" onClick={() => navigate("/manage")}>
              <span className="bq-coaches-team-link-icon"><Icon name="settings" size={20} /></span>
              <span className="bq-grow">
                <span className="bq-coaches-team-link-title">{t("team.tiers")}</span>
                <span className="bq-coaches-team-link-sub">{t("team.tiers.sub")}</span>
              </span>
              <span className="bq-coaches-team-chevron"><Icon name="chevron-right" size={18} /></span>
            </button>
          )}
        </div>

        {desktop && (
          <aside className="bq-coaches-team-aside">
            <Card>
              {selected ? <CoachPanel key={`${selected}-${month}`} coachId={selected} month={month} /> : <div className="bq-note">{t("team.panel.empty")}</div>}
            </Card>
          </aside>
        )}
      </div>

      {!desktop && sheetPicked && (
        <Sheet open={!!picked} onClose={() => setPicked(null)}>
          <CoachPanel key={`${sheetPicked}-${month}`} coachId={sheetPicked} month={month} />
        </Sheet>
      )}
      <InviteFlow open={inviting} onClose={() => setInviting(false)} />
    </div>
  );
}
