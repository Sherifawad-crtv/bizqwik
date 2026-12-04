import { useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useSetHeader } from "../../../shared/screen/header";
import { useBackAction } from "../../../shared/screen/floatingActions";
import { Avatar } from "../../../design-system/components/Avatar";
import { Button } from "../../../design-system/components/Button";
import { Card } from "../../../design-system/components/Card";
import { ColumnChart } from "../../../design-system/components/ColumnChart";
import { EmptyState } from "../../../design-system/components/EmptyState";
import { GradientHeader, HeaderChip } from "../../../design-system/components/GradientHeader";
import { Delta, FirstMonth, KpiTile } from "../../../design-system/components/KpiTile";
import { MonthSwitcher } from "../../../design-system/components/MonthSwitcher";
import { Num } from "../../../design-system/components/Num";
import { Segmented } from "../../../design-system/components/Segmented";
import { Spinner } from "../../../design-system/components/Spinner";
import { useLatch } from "../../../shared/hooks/useLatch";
import { dateLabel, fmt, monthAbbr, monthLabel } from "../../../shared/format";
import { useT } from "../../../shared/i18n/i18n";
import { Name } from "../../../shared/i18n/Name";
import type { Rollup } from "../../../shared/types";
import { badgeOf, stepMonth } from "../domain/team";
import { byDay, entryFor, monthEntries, pctChange, previousEntry, ptClients, ptSold, tierOf } from "../domain/profile";
import { CURRENT_MONTH, useCoachProfile } from "./hooks/useCoaches";
import { CoachMonthActions } from "./CoachMonthActions";
import { DaySessionsSheet } from "./DaySessionsSheet";
import { MarkPaidSheet } from "./MonthSheets";
import { MonthBadge } from "./MonthBadge";
import "./CoachDetail.css";

type Tab = "overview" | "sessions" | "pt" | "payouts";

/** A coach's profile: who they are, how the month is going compared with the one before, what they
 * sold, who their private clients are and what has been paid out. Reached from Team and from History. */
export function CoachDetail() {
  const { id = "" } = useParams<{ id: string }>();
  const { t, egp } = useT();
  const location = useLocation();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const fromState = (location.state as { month?: string; from?: "history" | "team" } | null) ?? {};
  const asked = params.get("month") ?? fromState.month;
  const month = asked && /^\d{4}-\d{2}$/.test(asked) && asked <= CURRENT_MONTH ? asked : CURRENT_MONTH;
  const setMonth = (m: string) => setParams({ month: m }, { replace: true, state: location.state });
  const [tab, setTab] = useState<Tab>("overview");
  const [day, setDay] = useState<string | null>(null);
  const [paying, setPaying] = useState<{ row: Rollup; month: string } | null>(null);
  const dayOpen = useLatch(day);
  const payingOpen = useLatch(paying);

  const goBack = () => (location.key !== "default" ? navigate(-1) : navigate(fromState.from === "history" ? `/history?month=${month}` : "/coaches"));
  useSetHeader({ kicker: t("team.kicker"), title: t("team.title") }, [t]);
  useBackAction(goBack);

  const { data } = useCoachProfile(id, month);
  if (!data) return <Spinner />;

  const entries = monthEntries(data.year, id);
  const row = entryFor(entries, month);
  const prev = previousEntry(entries, month);
  const latest = [...entries].reverse().find((e) => e.row)?.row ?? null;
  const who = row ?? latest;
  if (!who) return <EmptyState icon="coaches" title={t("coach.notFound")} />;

  const tier = tierOf(data.tiers, who.tierId);
  const sold = ptSold(data.packages);
  const soldPrev = ptSold(data.prevPackages);
  const delta = (cur: number, before: number | undefined) => (prev ? <Delta pct={pctChange(cur, before)} tone="neutral" /> : <FirstMonth />);
  const days = byDay(data.sessions);
  const pt = ptClients(data.clients, id);

  const chartData = entries.map((e) => ({
    key: e.month,
    label: monthAbbr(e.month),
    values: [e.row?.groupTotal ?? 0, e.row?.privateTotal ?? 0],
    title: `${monthLabel(e.month)} · ${t("team.sheet.group")} ${egp(e.row?.groupTotal ?? 0)} · ${t("team.sheet.private")} ${egp(e.row?.privateTotal ?? 0)}`,
  }));

  const settledRows = [...entries].reverse().filter((e): e is { month: string; row: Rollup } => !!e.row && e.row.state !== "logging" && e.row.total > 0);

  const overview = (
    <>
      <div className="bq-coaches-profile-tiles">
        <KpiTile icon="calendar" label={t("coach.tile.sessions")} value={fmt(row?.count ?? 0)} delta={delta(row?.count ?? 0, prev?.count)} />
        {/* TODO(backend): coaching hours aren't recorded, only sessions. Shown once sessions carry a duration. */}
        <KpiTile icon="history" label={t("coach.tile.hours")} value="–" sub={t("coach.tile.hours.todo")} />
        <KpiTile icon="wallet" label={t("coach.tile.pt")} value={egp(sold.amount)} sub={t("coach.tile.pt.sub", { count: sold.bundles })} delta={delta(sold.amount, soldPrev.amount)} />
        <KpiTile icon="cash" label={t("coach.tile.earned")} value={egp(row?.total ?? 0)} delta={delta(row?.total ?? 0, prev?.total)} />
      </div>

      {row && (
        <Card className="bq-coaches-profile-payout" data-testid="payout-card">
          <div className="bq-coaches-profile-payout-top">
            <span className="bq-text-headline">{t("coach.payout.title", { month: monthLabel(month) })}</span>
            <MonthBadge badge={badgeOf(row)} />
          </div>
          <span className="bq-stat-lg"><Num value={row.total} /></span>
          <dl className="bq-coaches-profile-split">
            <div><dt>{t("coach.payout.group")}</dt><dd className="tabular">{egp(row.groupTotal)}</dd></div>
            <div><dt>{t("coach.payout.private")}</dt><dd className="tabular">{egp(row.privateTotal)}</dd></div>
            {row.state !== "logging" && <div><dt>{t("coach.payout.paidSoFar")}</dt><dd className="tabular">{egp(row.paidAmount)}</dd></div>}
            {row.state !== "logging" && <div><dt>{t("coach.payout.left")}</dt><dd className="tabular">{egp(row.remaining)}</dd></div>}
          </dl>
          <CoachMonthActions row={row} month={month} onAdd={() => setTab("sessions")} />
        </Card>
      )}

      <Card className="bq-coaches-profile-chart">
        <div>
          <div className="bq-text-headline">{t("coach.chart.title")}</div>
          <div className="bq-note">{t("coach.chart.sub")}</div>
        </div>
        <ColumnChart
          data={chartData}
          stacked
          ariaLabel={t("coach.chart.aria")}
          series={[
            { key: "group", label: t("team.sheet.group"), tone: "primary" },
            { key: "private", label: t("team.sheet.private"), tone: "neutral" },
          ]}
        />
      </Card>
    </>
  );

  const sessionsTab =
    days.length === 0 ? (
      <EmptyState icon="calendar" title={t("coach.sessions.empty")} />
    ) : (
      <Card pad="none" clip>
        {days.map((d) => (
          <button key={d.date} type="button" className="bq-plain bq-scale bq-coaches-profile-row" onClick={() => setDay(d.date)}>
            <span className="bq-grow">{dateLabel(d.date)}</span>
            <span className="bq-note">{t("coach.sessions.day", { count: d.sessions.length })}</span>
          </button>
        ))}
      </Card>
    );

  const ptTab =
    pt.length === 0 ? (
      <EmptyState icon="clients" title={t("coach.pt.empty")} />
    ) : (
      <Card pad="none" clip>
        {pt.map((p) => (
          <button key={p.client.id} type="button" className="bq-plain bq-scale bq-coaches-profile-row" onClick={() => navigate(`/clients/${p.client.id}`)}>
            <Avatar name={p.client.name} size={40} />
            <span className="bq-grow bq-min-w-0">
              <b><Name>{p.client.name}</Name></b>
              <span className="bq-note bq-block">{t("coach.pt.left", { left: fmt(p.left), total: fmt(p.total) })} · {t("coach.pt.until", { date: dateLabel(p.until) })}</span>
            </span>
            <span className="bq-coaches-profile-pt-flag" data-due={p.renewDue ? "" : undefined}>{p.ended ? t("coach.pt.ended") : p.renewDue ? t("coach.pt.renew") : t("coach.pt.ok")}</span>
          </button>
        ))}
      </Card>
    );

  const payoutsTab =
    settledRows.length === 0 ? (
      <EmptyState icon="wallet" title={t("coach.payouts.empty")} />
    ) : (
      <Card pad="none" clip>
        {settledRows.map(({ month: m, row: r }) => (
          <div key={m} className="bq-coaches-profile-row">
            <span className="bq-grow">
              <b>{monthLabel(m)}</b>
              <span className="bq-note bq-block">{r.paidAt ? t("coach.payouts.paidOn", { date: dateLabel(r.paidAt.slice(0, 10)) }) : <MonthBadge badge={badgeOf(r)} />}</span>
            </span>
            <b className="tabular">{egp(r.total)}</b>
            {r.state === "settled" && r.remaining > 0 && <Button onClick={() => setPaying({ row: r, month: m })}>{t("team.sheet.markPaid")}</Button>}
          </div>
        ))}
      </Card>
    );

  return (
    <div className="bq-coaches-profile" data-testid="coach-profile">
      <GradientHeader className="bq-coaches-profile-header">
        <Avatar name={who.name} size={64} src={who.avatarUrl} />
        <div className="bq-grow bq-min-w-0">
          <h1 className="bq-text-title-1 bq-coaches-profile-name"><Name>{who.name}</Name></h1>
          <div className="bq-coaches-profile-chips">
            <HeaderChip>{tier?.name ?? who.tierName ?? t("coach.header.noTier")}</HeaderChip>
            <HeaderChip>{t("coach.header.rate", { rate: egp(who.rate) })}</HeaderChip>
            {tier && <HeaderChip>{t("coach.header.cut", { pct: fmt(tier.privateCutPct) })}</HeaderChip>}
          </div>
          {/* TODO(backend): the coach's phone number isn't on the roster endpoint yet. */}
        </div>
      </GradientHeader>

      <div className="bq-coaches-profile-bar">
        <Segmented<Tab>
          value={tab}
          onChange={setTab}
          options={[
            { value: "overview", label: t("coach.tab.overview") },
            { value: "sessions", label: t("coach.tab.sessions") },
            { value: "pt", label: t("coach.tab.pt") },
            { value: "payouts", label: t("coach.tab.payouts") },
          ]}
        />
        <MonthSwitcher
          label={monthLabel(month)}
          prevLabel={t("common.prevMonth")}
          nextLabel={t("common.nextMonth")}
          onPrev={() => setMonth(stepMonth(month, -1))}
          onNext={() => setMonth(stepMonth(month, 1))}
          canNext={month < CURRENT_MONTH}
        />
      </div>

      <div className="bq-coaches-profile-body">{tab === "overview" ? overview : tab === "sessions" ? sessionsTab : tab === "pt" ? ptTab : payoutsTab}</div>

      {dayOpen && (
        <DaySessionsSheet
          open={!!day}
          onClose={() => setDay(null)}
          coachId={id}
          month={month}
          date={dayOpen}
          sessions={data.sessions.filter((s) => s.date === dayOpen)}
          rate={who.rate}
          editable={row?.state === "logging"}
        />
      )}
      {payingOpen && <MarkPaidSheet open={!!paying} onClose={() => setPaying(null)} row={payingOpen.row} month={payingOpen.month} />}
    </div>
  );
}
