import { useNavigate } from "react-router-dom";
import { useSticky } from "../../../design-system/hooks/useSticky";
import { Avatar } from "../../../design-system/components/Avatar";
import { Segmented } from "../../../design-system/components/Segmented";
import { Spinner } from "../../../design-system/components/Spinner";
import { SectionCard } from "../../../design-system/components/Card";
import { GradientHeader, HeaderChip } from "../../../design-system/components/GradientHeader";
import { ColumnChart } from "../../../design-system/components/ColumnChart";
import { BarList } from "../../../design-system/components/BarList";
import { Delta, FirstMonth, KpiTile } from "../../../design-system/components/KpiTile";
import { EmptyState } from "../../../design-system/components/EmptyState";
import { Icon } from "../../../design-system/components/Icon";
import { Num } from "../../../design-system/components/Num";
import { caption } from "../../../design-system/components/chartHelpers";
import { useAuth } from "../../../shared/session/auth";
import { useSetHeader } from "../../../shared/screen/header";
import { fmt, monthAbbr } from "../../../shared/format";
import { useT } from "../../../shared/i18n/i18n";
import { Name } from "../../../shared/i18n/Name";
import { changePct, shares } from "../domain/founder";
import { useFounderOverview } from "./hooks/useFounderOverview";
import { NeedsYou } from "./NeedsYou";
import "./FounderOverview.css";

type Range = "1" | "3" | "6" | "12";
type Breakdown = "service" | "type";
const RANGES: Range[] = ["1", "3", "6", "12"];

/** The founder's home: a violet header with the one number that matters (profit), what needs them, how
 * the business moved month by month, and where the money came from. Every figure is the Accounting
 * profit-and-loss definition, so Overview and Accounting never disagree. */
export function FounderOverview() {
  const { profile } = useAuth();
  const { t, egp } = useT();
  const navigate = useNavigate();
  const [range, setRange] = useSticky<Range>("range", "1", { valid: (v) => RANGES.includes(v as Range) });
  const [breakdown, setBreakdown] = useSticky<Breakdown>("breakdown", "service", { valid: (v) => v === "service" || v === "type" });
  const { data, error } = useFounderOverview(Number(range));
  useSetHeader({ kicker: t("overview.kicker"), title: t("nav.oversight") }, [t]);

  if (!profile) return null;
  const n = Number(range);
  const versus = n === 1 ? t("common.vsLastMonth") : t("common.vsMonthsBefore", { n });
  // The change against before, or "First month" when there is too little history to say.
  const change = (cur: number, prev: number | undefined, tone: "good" | "neutral") =>
    data?.previous ? (cur > 0 ? <Delta pct={changePct(cur, prev)} tone={tone} /> : null) : data?.firstMonths ? <FirstMonth /> : null;
  const signed = (v: number) => `${v < 0 ? "−" : ""}${fmt(Math.abs(v))}`;

  return (
    <div className="bq-money-founder">
      <GradientHeader className="bq-money-founder-header">
        <div className="bq-money-founder-hello">
          <Avatar name={profile.name} size={44} src={profile.avatarUrl} />
          <div className="bq-money-founder-hello-text">
            <div className="bq-text-title-2">{t("overview.greeting", { name: profile.name.split(" ")[0] })}</div>
            <div className="bq-money-founder-subtle">{t("overview.kicker")}</div>
          </div>
        </div>
        <div className="bq-money-founder-range" aria-label={t("overview.range.aria")}>
          <Segmented value={range} onChange={setRange} options={RANGES.map((r) => ({ value: r, label: t(`overview.range.${r}` as const) }))} />
        </div>
        <div className="bq-money-founder-profit-label">{t("overview.profit")} · {t("unit.egp")}</div>
        <div className="bq-money-founder-profit bq-stat-xl" data-testid="profit">
          {data ? <Num value={data.totals.profit} format={signed} /> : <span className="tabular">–</span>}
        </div>
        <div className="bq-money-founder-definition">{t("overview.profit.def")}</div>
        {data && (
          <div className="bq-money-founder-chips">
            <HeaderChip data-testid="chip-revenue">{t("overview.revenue")} <b className="tabular">{fmt(data.totals.revenue)}</b></HeaderChip>
            <HeaderChip data-testid="chip-expenses">{t("overview.expenses")} <b className="tabular">{fmt(data.totals.expenses)}</b></HeaderChip>
            {data.shown.length > 0 && <span className="bq-money-founder-period">{caption(data.shown.map((m) => m.month))}</span>}
          </div>
        )}
      </GradientHeader>

      {error && <div className="bq-error bq-rise">{error}</div>}

      {!data ? (
        <Spinner />
      ) : (
        <div className="bq-money-founder-grid">
          <div className="bq-money-founder-side">
            <NeedsYou />
            <div className="bq-money-founder-tiles">
              <KpiTile
                label={t("overview.subscribers")}
                icon="coaches"
                value={<Num value={data.report.activeSubscribers.total} />}
                sub={t("overview.subscribers.sub", { groupPlans: fmt(data.report.activeSubscribers.groupPlans), ptPackages: fmt(data.report.activeSubscribers.ptPackages) })}
                // TODO: a change in subscribers needs last month's count; the backend only reports who is active now.
              />
              <KpiTile
                label={t("overview.payouts")}
                icon="topay"
                value={<Num value={data.totals.payouts} />}
                sub={data.previous && data.totals.payouts > 0 ? versus : undefined}
                delta={change(data.totals.payouts, data.previous?.payouts, "neutral")}
              />
            </div>
          </div>

          <div className="bq-money-founder-main">
            <SectionCard title={t("overview.chart.title")} sub={`${caption(data.trend.map((m) => m.month))} · ${t("overview.chart.sub")} · ${t("unit.egp")}`}>
              {data.trend.every((m) => m.netRevenue === 0 && m.coachPayouts === 0) ? (
                <EmptyState compact icon="insights" title={t("overview.chart.empty")} />
              ) : (
                <ColumnChart
                  ariaLabel={t("overview.chart.aria")}
                  series={[
                    { key: "revenue", label: t("overview.chart.revenue"), tone: "primary" },
                    { key: "payouts", label: t("overview.chart.payouts"), tone: "neutral" },
                  ]}
                  data={data.trend.map((m) => ({
                    key: m.month,
                    label: monthAbbr(m.month),
                    values: [Math.max(0, m.netRevenue), m.coachPayouts],
                    title: `${monthAbbr(m.month)} · ${t("overview.chart.revenue")} ${egp(m.netRevenue)} · ${t("overview.chart.payouts")} ${egp(m.coachPayouts)}`,
                  }))}
                />
              )}
            </SectionCard>

            <SectionCard title={t("overview.where.title")} sub={`${caption(data.shown.map((m) => m.month))} · ${t("unit.egp")}`}>
              <div className="bq-money-founder-toggle">
                <Segmented
                  value={breakdown}
                  onChange={setBreakdown}
                  options={[
                    { value: "service", label: t("overview.where.service") },
                    { value: "type", label: t("overview.where.type") },
                  ]}
                />
              </div>
              {(() => {
                const slices = shares(breakdown === "service" ? data.report.byService : data.report.byType);
                return slices.every((s) => s.amount <= 0) ? (
                  <div className="bq-note">{t("overview.where.empty")}</div>
                ) : (
                  <BarList items={slices.map((s) => ({ key: s.key, label: s.label, valueLabel: egp(s.amount), share: s.share, note: `${fmt(Math.round(s.share * 100))}%` }))} />
                );
              })()}
            </SectionCard>

            <SectionCard title={t("overview.coach.title")} sub={t("overview.coach.sub")}>
              {data.report.byCoach.length === 0 ? (
                <EmptyState compact icon="coaches" title={t("overview.coach.empty")} />
              ) : (
                <div className="bq-money-founder-coaches">
                  <div className="bq-money-founder-coach-row bq-money-founder-coach-head">
                    <span>{t("overview.coach.name")}</span>
                    <span>{t("overview.coach.sold")}</span>
                    <span>{t("overview.coach.paid")}</span>
                  </div>
                  {data.report.byCoach.map((c) => (
                    <div className="bq-money-founder-coach-row" key={c.coachId}>
                      <span className="bq-money-founder-coach-name"><Name>{c.name}</Name></span>
                      <span className="tabular">{fmt(c.revenue)}</span>
                      <span className="tabular">{fmt(c.payouts)}</span>
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>

            <button type="button" className="bq-scale bq-card bq-money-founder-pnl" onClick={() => navigate("/accounting")}>
              <span className="bq-money-founder-pnl-icon"><Icon name="cash" size={20} /></span>
              <span className="bq-grow">
                <span className="bq-money-founder-pnl-title">{t("overview.pnl")}</span>
                <span className="bq-money-founder-pnl-sub">{t("overview.pnl.sub")}</span>
              </span>
              <span className="bq-money-founder-chevron"><Icon name="chevron-right" size={18} /></span>
            </button>
            <div className="bq-note bq-money-founder-note">{t("overview.note")}</div>
          </div>
        </div>
      )}
    </div>
  );
}
