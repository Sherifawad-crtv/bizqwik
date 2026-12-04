import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSticky } from "../../../design-system/hooks/useSticky";
import { useSetHeader } from "../../../shared/screen/header";
import { Button } from "../../../design-system/components/Button";
import { Card } from "../../../design-system/components/Card";
import { Chip } from "../../../design-system/components/Chip";
import { EmptyState } from "../../../design-system/components/EmptyState";
import { Icon } from "../../../design-system/components/Icon";
import { MonthSwitcher } from "../../../design-system/components/MonthSwitcher";
import { Segmented } from "../../../design-system/components/Segmented";
import { Sheet } from "../../../design-system/components/Sheet";
import { Spinner } from "../../../design-system/components/Spinner";
import { numberLocale } from "../../../design-system/format";
import { useIsMobile } from "../../../design-system/hooks/useIsMobile";
import { useNow } from "../../../shared/hooks/useNow";
import { useLatch } from "../../../shared/hooks/useLatch";
import { metaStr } from "../../../shared/domain/activityText";
import { dateLabel, fmt, monthLabel } from "../../../shared/format";
import { useT } from "../../../shared/i18n/i18n";
import { Name } from "../../../shared/i18n/Name";
import type { ActivityEntry, Rollup } from "../../../shared/types";
import { ACTIVITY_CHIPS, byDay, matchesChip, originalSale, signedAmount, toEvents, type ActivityChip, type Event } from "../domain/historyFeed";
import { sumRemaining, sumTotal } from "../domain/payroll";
import { badgeOf, stepMonth } from "../domain/team";
import { CURRENT_MONTH, useFounderActivity, useTeamMonth, useYear } from "./hooks/useCoaches";
import { MarkPaidSheet } from "./MonthSheets";
import { MonthBadge } from "./MonthBadge";
import "./FounderHistory.css";

type View = "payouts" | "activity";

/** The founder's History: what has been paid out to coaches, and everything that happened at the gym. */
export function FounderHistory() {
  const { t } = useT();
  const [view, setView] = useSticky<View>("view", "payouts", { url: true, valid: (v) => v === "payouts" || v === "activity" });
  useSetHeader({ kicker: t("hist.kicker"), title: t("hist.title") }, [t]);
  return (
    <div className="bq-coaches-fhistory">
      <h1 className="bq-text-large-title bq-coaches-fhistory-title">{t("hist.title")}</h1>
      <Segmented<View> value={view} onChange={setView} options={[{ value: "payouts", label: t("hist.tab.payouts") }, { value: "activity", label: t("hist.tab.activity") }]} />
      <div key={view} className="bq-rise">{view === "payouts" ? <Payouts /> : <Activity />}</div>
    </div>
  );
}

function Payouts() {
  const { t, egp } = useT();
  const navigate = useNavigate();
  const [month, setMonth] = useSticky("month", CURRENT_MONTH, { url: true, valid: (v) => /^\d{4}-\d{2}$/.test(v) && v <= CURRENT_MONTH });
  const [paying, setPaying] = useState<Rollup | null>(null);
  const payingShown = useLatch(paying);
  const rows = useTeamMonth(month);
  const year = useYear();
  if (!rows) return <Spinner />;

  const paid = rows.reduce((s, r) => s + r.paidAmount, 0);
  const awaiting = sumRemaining(rows);
  const logging = sumTotal(rows.filter((r) => r.state === "logging"));
  const earlier = (year ?? []).filter((m) => m.month < month).map((m) => ({ month: m.month, due: m.rows.filter((r) => r.state === "settled" && r.remaining > 0).length })).filter((m) => m.due > 0).reverse();

  return (
    <div className="bq-coaches-fhistory-stack">
      <MonthSwitcher label={monthLabel(month)} prevLabel={t("common.prevMonth")} nextLabel={t("common.nextMonth")} onPrev={() => setMonth(stepMonth(month, -1))} onNext={() => setMonth(stepMonth(month, 1))} canNext={month < CURRENT_MONTH} />
      <Card className="bq-coaches-fhistory-split" data-testid="payout-split">
        <div><span className="bq-label">{t("hist.pay.paid")}</span><b className="tabular">{egp(paid)}</b></div>
        <div><span className="bq-label">{t("hist.pay.awaiting")}</span><b className="tabular">{egp(awaiting)}</b></div>
        <div><span className="bq-label">{t("hist.pay.logging")}</span><b className="tabular">{egp(logging)}</b></div>
      </Card>
      {rows.length === 0 ? (
        <EmptyState icon="history" title={t("hist.pay.empty.title")} body={t("hist.pay.empty.body")} />
      ) : (
        <Card pad="none" clip>
          {rows.map((r) => (
            <div key={r.coachId} className="bq-coaches-fhistory-row" data-testid="payout-row">
              <button type="button" className="bq-plain bq-grow bq-min-w-0 bq-coaches-fhistory-who" onClick={() => navigate(`/coaches/${r.coachId}?month=${month}`, { state: { month, from: "history" } })}>
                <b><Name>{r.name}</Name></b>
                <span className="bq-note">{t("hist.pay.sessions", { count: fmt(r.count) })}</span>
              </button>
              <MonthBadge badge={badgeOf(r)} />
              <b className="tabular bq-coaches-fhistory-amount">{egp(r.total)}</b>
              {r.state === "settled" && r.remaining > 0 && <Button onClick={() => setPaying(r)}>{t("team.sheet.markPaid")}</Button>}
            </div>
          ))}
        </Card>
      )}
      <div className="bq-label">{t("hist.pay.earlier")}</div>
      {earlier.length === 0 ? (
        <div className="bq-note">{t("hist.pay.earlier.none")}</div>
      ) : (
        <Card pad="none" clip>
          {earlier.map((m) => (
            <button key={m.month} type="button" className="bq-plain bq-scale bq-coaches-fhistory-row" onClick={() => setMonth(m.month)}>
              <span className="bq-grow">{monthLabel(m.month)}</span>
              <span className="bq-note">{t("hist.pay.earlier.row", { count: fmt(m.due) })}</span>
              <span className="bq-coaches-fhistory-chevron"><Icon name="chevron-right" size={18} /></span>
            </button>
          ))}
        </Card>
      )}
      {payingShown && <MarkPaidSheet open={!!paying} onClose={() => setPaying(null)} row={payingShown} month={month} />}
    </div>
  );
}

const isolate = (name: string) => `⁨${name}⁩`;

function Activity() {
  const { t, egp } = useT();
  const navigate = useNavigate();
  const desktop = !useIsMobile();
  const data = useFounderActivity();
  const now = useNow();
  const [chip, setChip] = useState<ActivityChip>("all");
  const [picked, setPicked] = useState<Event | null>(null);
  const shown = useLatch(picked);
  if (!data) return <Spinner />;

  const events = toEvents(data.entries).filter((e) => matchesChip(e, chip));
  const timeOf = (iso: string) => new Date(iso).toLocaleTimeString(numberLocale(), { hour: "numeric", minute: "2-digit" });
  const dayName = (day: string) => {
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(now - 86400000).toISOString().slice(0, 10);
    return day === today ? t("common.today") : day === yesterday ? t("common.yesterday") : dateLabel(day);
  };

  const text = (e: ActivityEntry) => {
    const name = isolate(e.clientName ?? t("hist.ev.aMember"));
    const item = metaStr(e.meta, "title") ?? metaStr(e.meta, "name");
    switch (e.type) {
      case "check_in": return t("hist.ev.checkin", { name });
      case "class_booked": return t("hist.ev.booked", { name, item: item ?? t("hist.ev.aClass") });
      case "class_cancelled": return t("hist.ev.cancelled", { name });
      case "sale_dropin": return t("hist.ev.dropin", { name });
      case "refund_desk": case "wallet_refund": return t("hist.ev.refund", { name });
      case "booking_arrived": return t("hist.ev.arrived", { name });
      case "booking_no_show": return t("hist.ev.noShow", { name });
      case "points_earned": return t("hist.ev.points", { name });
      case "sale_package": case "sale_membership": case "sale_plan": case "class_collected": return t("hist.ev.bought", { name, item: item ?? t("hist.ev.aPlan") });
      default: return item ? t("hist.ev.generic", { name, item }) : t("hist.ev.generic", { name, item: e.type.replace(/_/g, " ") });
    }
  };
  const amountText = (e: Event) => {
    const v = signedAmount(e);
    return v === null ? "" : `${v < 0 ? "−" : ""}${egp(Math.abs(v))}`;
  };
  const sub = (e: Event) => [timeOf(e.entry.at), e.points > 0 ? t("hist.pts", { count: fmt(e.points) }) : null, e.entry.actorName].filter(Boolean).join(" · ");
  const flagText = (e: Event) => (e.flag ? (e.flag.key === "twice" ? t("hist.flag.twice", { minutes: fmt(e.flag.minutes) }) : t("hist.flag.arrivedNoShow")) : null);

  const row = (e: Event) => (
    <button key={e.entry.id} type="button" className="bq-plain bq-scale bq-coaches-fhistory-event" data-testid="activity-row" onClick={() => setPicked(e)}>
      <span className="bq-grow bq-min-w-0">
        <span className="bq-coaches-fhistory-event-text">{text(e.entry)}</span>
        <span className="bq-note bq-block">{sub(e)}</span>
        {e.flag && <span className="bq-coaches-fhistory-flag" data-testid="activity-flag">{flagText(e)}</span>}
      </span>
      {amountText(e) && <b className="tabular bq-coaches-fhistory-event-amount" data-refund={e.cat === "refund" ? "" : undefined}>{amountText(e)}</b>}
    </button>
  );

  const original = shown?.cat === "refund" ? originalSale(shown.entry, data.entries) : null;
  const client = shown ? data.clients.find((c) => c.name === shown.entry.clientName) : null;
  const detail = shown && (
    <div className="bq-coaches-fhistory-detail" data-testid="activity-detail">
      <div className="bq-label">{t("hist.detail.kicker")}</div>
      <div className="bq-text-title-2">{text(shown.entry)}</div>
      <dl className="bq-coaches-fhistory-facts">
        <div><dt>{t("hist.detail.when")}</dt><dd>{dateLabel(shown.entry.at.slice(0, 10))} · {timeOf(shown.entry.at)}</dd></div>
        <div><dt>{t("hist.detail.by")}</dt><dd>{shown.entry.actorName ?? t("hist.detail.byMember")}</dd></div>
        {amountText(shown) && <div><dt>{t("hist.detail.amount")}</dt><dd className="tabular">{amountText(shown)}</dd></div>}
        {original && <div><dt>{t("hist.detail.original")}</dt><dd>{dateLabel(original.at.slice(0, 10))} · {egp(original.amount ?? 0)}</dd></div>}
        {shown.points > 0 && <div><dt>{t("hist.detail.points")}</dt><dd className="tabular">{t("hist.pts", { count: fmt(shown.points) })}</dd></div>}
      </dl>
      {shown.flag && <div className="bq-coaches-fhistory-flag">{flagText(shown)}</div>}
      {client && <Button fullWidth size="lg" onClick={() => navigate(`/clients/${client.id}`)}>{t("hist.detail.open")}</Button>}
      <Button fullWidth variant="secondary" onClick={() => setPicked(null)}>{t("hist.detail.close")}</Button>
    </div>
  );

  return (
    <div className="bq-coaches-fhistory-stack">
      <div className="bq-coaches-fhistory-chips" role="group">
        {ACTIVITY_CHIPS.map((c) => <Chip key={c} on={chip === c} onClick={() => setChip(c)} testId={`achip-${c}`}>{t(`hist.chip.${c}`)}</Chip>)}
      </div>
      {events.length === 0 ? (
        <EmptyState icon="history" title={t("hist.empty.title")} body={t("hist.empty.body")} />
      ) : desktop ? (
        <Card pad="none" clip>
          <table className="bq-coaches-fhistory-table">
            <thead><tr><th>{t("hist.col.when")}</th><th>{t("hist.col.what")}</th><th>{t("hist.col.by")}</th><th>{t("hist.col.amount")}</th></tr></thead>
            <tbody>
              {events.map((e) => (
                <tr key={e.entry.id} data-testid="activity-row" onClick={() => setPicked(e)}>
                  <td>{dateLabel(e.entry.at.slice(0, 10))} · {timeOf(e.entry.at)}</td>
                  <td>{text(e.entry)}{e.points > 0 && <span className="bq-note"> · {t("hist.pts", { count: fmt(e.points) })}</span>}{e.flag && <span className="bq-coaches-fhistory-flag" data-testid="activity-flag">{flagText(e)}</span>}</td>
                  <td>{e.entry.actorName ?? "—"}</td>
                  <td className="tabular bq-coaches-fhistory-event-amount" data-refund={e.cat === "refund" ? "" : undefined}>{amountText(e)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : (
        byDay(events).map((d) => (
          <section key={d.day}>
            <div className="bq-label bq-coaches-fhistory-day">{dayName(d.day)}</div>
            <Card pad="none" clip>{d.events.map(row)}</Card>
          </section>
        ))
      )}
      {shown && (
        <Sheet open={!!picked} onClose={() => setPicked(null)} placement={desktop ? "side" : undefined}>
          {detail}
        </Sheet>
      )}
    </div>
  );
}
