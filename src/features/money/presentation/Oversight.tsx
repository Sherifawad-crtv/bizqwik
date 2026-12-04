import { EmptyState } from "../../../design-system/components/EmptyState";
import { useSticky } from "../../../design-system/hooks/useSticky";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../shared/session/auth";
import { useSetHeader } from "../../../shared/screen/header";
import { fmt } from "../../../shared/format";
import { HomeAvatar } from "../../../shared/components/HomeAvatar";
import { Icon } from "../../../design-system/components/Icon";
import { Segmented } from "../../../design-system/components/Segmented";
import { Spinner } from "../../../design-system/components/Spinner";
import { caption, pctChange } from "../../../design-system/components/chartHelpers";
import { RevenueChart, ShareBars } from "../../../shared/components/MoneyCharts";
import { Delta, FirstMonth, KpiTile } from "../../../design-system/components/KpiTile";
import { SectionCard } from "../../../design-system/components/Card";
import { Num } from "../../../design-system/components/Num";
import { rangeCoverage } from "../domain/money";
import { useRevenueOverview } from "./hooks/useMoney";
import { NeedsYou } from "./NeedsYou";
import { RevenueHero } from "../../../shared/components/RevenueHero";
import { revenueDefinition } from "../../../shared/domain/refunds";
import "./Oversight.css";

type Range = "1" | "3" | "6" | "12";

type Breakdown = "service" | "type";

const RANGE_OPTIONS: { value: Range; label: string }[] = [
  { value: "1", label: "MONTH" },
  { value: "3", label: "3M" },
  { value: "6", label: "6M" },
  { value: "12", label: "12M" },
];

/** The founder's home. Order follows the owner's questions: how much came in
 * (revenue, vs before), what's left after coaches (profit), where the business
 * stands (subscribers, credit owed), how it moved, where it came from. Revenue
 * is counted when a sale happens (any tender except wallet). */
export function Oversight() {
  const { profile } = useAuth();
  // The founder (department head) gets the four-tile overview; the accountant's Revenue screen keeps the big card.
  const founder = profile?.role === "dept_head";
  const navigate = useNavigate();
  const [range, setRange] = useSticky<Range>("range", "1", { valid: (v) => ["1","3","6","12"].includes(v) });
  const [breakdown, setBreakdown] = useSticky<Breakdown>("breakdown", "service", { valid: (v) => v === "service" || v === "type" });
  const { data, error } = useRevenueOverview(Number(range));
  useSetHeader({ kicker: "BUSINESS", title: "Overview" }, []);

  if (!profile) return null;

  const n = Number(range);
  const report = data?.report;
  const subs = report?.activeSubscribers;
  // How much history the business really has, and so how much of this view can be real.
  const { depth, shown, short, compare, firstMonths } = rangeCoverage(data ?? null, n);
  const prevLabel = n === 1 ? "last month" : `the ${n} months before`;
  // The change against before, or "First month" when there is too little history to say.
  // Nothing yet this period (the month just started): no percentage, it would only say "down 100%".
  const change = (cur: number, prev: number | undefined, tone: "good" | "neutral") =>
    compare ? (cur > 0 ? <Delta pct={pctChange(cur, prev ?? 0)} tone={tone} /> : null) : firstMonths ? <FirstMonth /> : null;
  // The period a change is measured against is said once, under the number (not inside the pill).
  const versus = compare ? `vs ${prevLabel}` : undefined;
  // Payouts are the settled ones (what the P&L books); what is earned but not yet settled is said beside them.
  const stillUnsettled = report ? Math.max(0, (report.totals.owedPayouts ?? report.totals.payouts) - report.totals.payouts) : 0;
  const payoutsSub = [data?.net ? "Settled" : "Owed", stillUnsettled > 0 ? `${fmt(stillUnsettled)} not yet settled` : undefined, report && report.totals.payouts > 0 ? versus : undefined].filter(Boolean).join(" · ");
  const profitSub = data?.net ? "Revenue − all expenses" : "Revenue − coach payouts";

  return (
    <div>
      <HomeAvatar name={profile.name} avatarUrl={profile.avatarUrl} greeting={`Hi, ${profile.name.split(" ")[0]}`} />

      {error && (
        <div className="bq-rise bq-money-oversight-error">{error}</div>
      )}

      {founder && <NeedsYou />}

      <div className="bq-money-oversight-range-bar">
        <Segmented value={range} onChange={setRange} options={RANGE_OPTIONS} />
        {data && shown.length > 0 && (
          <span className="bq-money-oversight-range-caption">{caption(shown.map((m) => m.month))}</span>
        )}
      </div>

      {!data || !report ? (
        <Spinner />
      ) : (
        <>
          {short && (
            <div className="bq-money-oversight-young-notice">
              <span className="bq-fg-secondary bq-flex bq-flex-none bq-mt-px">
                <Icon name="insights" size={18} />
              </span>
              <span className="bq-money-oversight-young-text">
                <b className="bq-fg-primary">{depth === 1 ? "You have 1 month of data." : `You have ${depth} months of data.`}</b>{" "}
                {`That's all this ${n}-month view can show. Trends and comparisons with earlier periods appear as you keep selling and logging sessions.`}
              </span>
            </div>
          )}

          {founder ? (
            // The founder's overview: four equal tiles, no big revenue card.
            <div className="bq-money-oversight-kpis">
              <KpiTile label="PROFIT" icon="insights" value={<Num value={report.totals.profit} />} sub={[profitSub, report.totals.profit > 0 ? versus : undefined].filter(Boolean).join(" · ")} delta={change(report.totals.profit, compare?.profit, "good")} />
              <KpiTile label="REVENUE" icon="wallet" value={<Num value={report.totals.revenue} />} sub={[revenueDefinition(data.net), report.totals.revenue > 0 ? versus : undefined].filter(Boolean).join(" · ")} delta={change(report.totals.revenue, compare?.revenue, "good")} />
              <KpiTile label="ACTIVE SUBSCRIBERS" icon="coaches" value={<Num value={subs?.total ?? 0} />} />
              <KpiTile label="COACH PAYOUTS" icon="topay" value={<Num value={report.totals.payouts} />} sub={payoutsSub} delta={change(report.totals.payouts, compare?.payouts, "neutral")} />
            </div>
          ) : (
            <>
            <RevenueHero
              value={report.totals.revenue}
              delta={change(report.totals.revenue, compare?.revenue, "good")}
              definition={revenueDefinition(data.net)}
              detail={compare && compare.revenue > 0 ? `vs ${fmt(compare.revenue)} ${prevLabel}` : undefined}
            />

            <div className="bq-money-oversight-kpis">
              <KpiTile label="PROFIT" icon="insights" value={<Num value={report.totals.profit} />} sub={profitSub} delta={change(report.totals.profit, compare?.profit, "good")} />
              <KpiTile label="COACH PAYOUTS" icon="topay" value={<Num value={report.totals.payouts} />} sub={payoutsSub} delta={change(report.totals.payouts, compare?.payouts, "neutral")} />
              <KpiTile label="ACTIVE SUBSCRIBERS" icon="coaches" value={<Num value={subs?.total ?? 0} />} sub={`${subs?.groupPlans ?? 0} group plan · ${subs?.ptPackages ?? 0} PT`} />
              <KpiTile label="WALLET CREDIT" icon="wallet" value={<Num value={report.walletLiability} />} sub="Unspent, owed to members" />
            </div>
            </>
          )}

          <SectionCard title="REVENUE VS COACH PAYOUTS" sub={`${caption(data.trend.map((m) => m.month))} · BY MONTH · EGP`}>
            <RevenueChart months={data.trend} />
          </SectionCard>

          <SectionCard title="WHERE THE MONEY CAME FROM" sub={`${caption(shown.map((m) => m.month))} · EGP`}>
            <div className="bq-mb-4">
              <Segmented
                value={breakdown}
                onChange={setBreakdown}
                options={[
                  { value: "service", label: "SERVICE" },
                  { value: "type", label: "TYPE" },
                ]}
              />
            </div>
            <ShareBars slices={breakdown === "service" ? report.byService : report.byType} />
          </SectionCard>

          <SectionCard title="BY COACH" sub="PRIVATE TRAINING SOLD · WHAT THEY EARNED">
            {report.byCoach.length === 0 ? (
              <EmptyState compact icon="coaches" title="No coach activity in this period" body="Coaches appear here once they sell PT or get paid for sessions in these months." />
            ) : (
              <div className="bq-flex bq-col">
                <div className="bq-money-oversight-coach-headers">
                  <span>COACH</span>
                  <span className="bq-text-right">PT SOLD</span>
                  <span className="bq-text-right">EARNED</span>
                </div>
                {report.byCoach.map((c) => (
                  <div className="bq-money-oversight-coach-row" key={c.coachId}>
                    <span className="bq-money-oversight-coach-name">{c.name}</span>
                    <span className="tabular bq-money-oversight-coach-sold">{fmt(c.revenue)}</span>
                    <span className="tabular bq-money-oversight-coach-paid">{fmt(c.payouts)}</span>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          {profile.role === "dept_head" && (
            <button
              className="bq-scale bq-card bq-money-oversight-pnl-link"
              onClick={() => navigate("/accounting")}
            >
              <span className="bq-money-oversight-pnl-icon">
                <Icon name="cash" size={16} />
              </span>
              <span className="bq-money-oversight-pnl-title">Profit &amp; loss</span>
              <span className="bq-fg-tertiary bq-flex">
                <Icon name="chevron-right" size={16} />
              </span>
            </button>
          )}

          <div className="bq-money-oversight-revenue-note">
            Revenue counts every sale when it happens — cash or card. Wallet top-ups and wallet-paid sales aren't counted twice.
          </div>
        </>
      )}
    </div>
  );
}
