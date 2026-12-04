import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useSetHeader } from "../../../shared/screen/header";
import { useBackAction } from "../../../shared/screen/floatingActions";
import { Avatar } from "../../../design-system/components/Avatar";
import { CapacityBar } from "../../../design-system/components/CapacityBar";
import { Card } from "../../../design-system/components/Card";
import { ColumnChart } from "../../../design-system/components/ColumnChart";
import { ConfirmSheet } from "../../../design-system/components/ConfirmSheet";
import { EmptyState } from "../../../design-system/components/EmptyState";
import { GradientHeader, HeaderChip } from "../../../design-system/components/GradientHeader";
import { KpiTile } from "../../../design-system/components/KpiTile";
import { RowMenu } from "../../../design-system/components/RowMenu";
import { Segmented } from "../../../design-system/components/Segmented";
import { Spinner } from "../../../design-system/components/Spinner";
import { StatusBadge } from "../../../design-system/components/Tag";
import { numberLocale } from "../../../design-system/format";
import { useNow } from "../../../shared/hooks/useNow";
import { dateLabel, fmt, monthAbbr, monthLabel } from "../../../shared/format";
import { useT } from "../../../shared/i18n/i18n";
import { Name } from "../../../shared/i18n/Name";
import { entriesOf, planCard, pointsOf, purchasesOf, spentOf, visitsByMonth, visitsOf, visitsPerWeek } from "../domain/clientProfile";
import { statusOf } from "../domain/founderClients";
import { deleteClient } from "./hooks/useClientActions";
import { useFounderClient } from "./hooks/useFounderClient";
import { ClientEditSheet } from "./Sheets";
import "./FounderClientProfile.css";

type Tab = "overview" | "visits" | "purchases";

const stamp = (iso: string, t: ReturnType<typeof useT>["t"]) =>
  t("cprofile.at", { date: dateLabel(iso.slice(0, 10)), time: new Date(iso).toLocaleTimeString(numberLocale(), { hour: "numeric", minute: "2-digit" }) });

/** A client as the founder sees them: the plan and how long is left, what they spent, how often they come.
 * There is nothing to sell here: a renewal is sold at the front desk. */
export function FounderClientProfile() {
  const { id = "" } = useParams<{ id: string }>();
  const { t, egp } = useT();
  const navigate = useNavigate();
  const now = useNow();
  const [tab, setTab] = useState<Tab>("overview");
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const data = useFounderClient(id);

  useSetHeader({ kicker: t("clients.kicker"), title: t("clients.title") }, [t]);
  useBackAction(() => navigate("/clients"));

  if (!data) return <Spinner />;
  const { client, activity, coaches, currentMonth } = data;
  if (!client) return <EmptyState icon="clients" title={t("cprofile.notFound")} />;

  const mine = entriesOf(activity, client);
  const visits = visitsOf(mine);
  const buys = purchasesOf(mine);
  const card = planCard(client, now);
  const status = statusOf(card.facts);
  const coach = coaches.find((c) => c.id === client.assignedCoachId)?.name ?? null;
  const last = visits[0];
  const chart = visitsByMonth(visits, currentMonth).map((m) => ({
    key: m.month,
    label: monthAbbr(m.month),
    values: [m.count],
    title: `${monthLabel(m.month)} · ${t("cprofile.chart.series")} ${fmt(m.count)}`,
  }));

  const overview = (
    <>
      <Card className="bq-clients-fprofile-plan" data-testid="plan-card">
        <div className="bq-clients-fprofile-plan-top">
          <span className="bq-text-headline">{card.name || t("cprofile.plan.title")}</span>
          <StatusBadge tone={status.tone}>{t(status.key, "count" in status ? { count: fmt(status.count) } : undefined)}</StatusBadge>
        </div>
        {card.facts.endsOn ? (
          <>
            <span className="bq-note">{t("cprofile.plan.until", { date: dateLabel(card.facts.endsOn) })}{card.facts.state === "active" && card.facts.daysLeft !== null ? ` · ${t("cprofile.plan.daysLeft", { count: fmt(Math.max(0, card.facts.daysLeft)) })}` : ` · ${t("cprofile.plan.ended")}`}</span>
            <CapacityBar value={card.remaining} label={t("cprofile.plan.progress")} />
          </>
        ) : (
          <span className="bq-note">{t("cprofile.plan.none")}</span>
        )}
        <span className="bq-note">{t("cprofile.plan.renewal")}</span>
      </Card>

      <div className="bq-clients-fprofile-tiles">
        {/* TODO(backend): Spent is derived from the staff feed (sales minus refunds), not a per-client total. */}
        <KpiTile icon="cash" label={t("cprofile.tile.spent")} value={egp(spentOf(mine))} />
        <KpiTile icon="calendar" label={t("cprofile.tile.visits")} value={fmt(visits.length)} />
        <KpiTile icon="history" label={t("cprofile.tile.perWeek")} value={fmt(visitsPerWeek(visits, now))} sub={t("cprofile.tile.perWeek.sub")} />
        <KpiTile icon="gift" label={t("cprofile.tile.points")} value={fmt(pointsOf(mine))} />
      </div>

      <Card className="bq-clients-fprofile-chart">
        <div className="bq-text-headline">{t("cprofile.chart.title")}</div>
        <ColumnChart data={chart} series={[{ key: "visits", label: t("cprofile.chart.series"), tone: "primary" }]} ariaLabel={t("cprofile.chart.aria")} />
      </Card>

      <Card className="bq-clients-fprofile-facts">
        <div><span className="bq-label">{t("cprofile.coach.title")}</span><b>{coach ? <Name>{coach}</Name> : t("cprofile.coach.none")}</b></div>
        <div><span className="bq-label">{t("cprofile.lastCheckIn")}</span><b>{last ? stamp(last.at, t) : t("cprofile.lastCheckIn.never")}</b></div>
      </Card>
    </>
  );

  const visitsTab =
    visits.length === 0 ? (
      <EmptyState icon="calendar" title={t("cprofile.visits.empty")} />
    ) : (
      <Card pad="none" clip>{visits.map((v) => <div key={v.id} className="bq-clients-fprofile-row">{stamp(v.at, t)}</div>)}</Card>
    );
  const purchasesTab =
    buys.length === 0 ? (
      <EmptyState icon="cash" title={t("cprofile.purchases.empty")} />
    ) : (
      <Card pad="none" clip>
        {buys.map((b) => (
          <div key={b.id} className="bq-clients-fprofile-row">
            <span className="bq-grow">
              <b>{typeof b.meta?.name === "string" ? b.meta.name : typeof b.meta?.title === "string" ? b.meta.title : t("cprofile.purchase.generic")}</b>
              <span className="bq-note bq-block">{stamp(b.at, t)}</span>
            </span>
            <b className="tabular">{egp(b.amount ?? 0)}</b>
          </div>
        ))}
      </Card>
    );

  return (
    <div className="bq-clients-fprofile" data-testid="client-profile">
      <GradientHeader className="bq-clients-fprofile-header">
        <Avatar name={client.name} size={64} />
        <div className="bq-grow bq-min-w-0">
          <h1 className="bq-text-title-1 bq-clients-fprofile-name"><Name>{client.name}</Name></h1>
          <div className="bq-clients-fprofile-chips">
            {client.phone && <HeaderChip><bdi>{client.phone}</bdi></HeaderChip>}
            <HeaderChip>{t(status.key, "count" in status ? { count: fmt(status.count) } : undefined)}</HeaderChip>
          </div>
        </div>
        <span className="bq-clients-fprofile-more">
          <RowMenu label={t("cprofile.more")} items={[{ label: t("clients.actions.edit"), icon: "pencil", onClick: () => setEditing(true) }, { label: t("clients.actions.delete"), icon: "trash", danger: true, onClick: () => setDeleting(true) }]} />
        </span>
      </GradientHeader>

      <Segmented<Tab>
        value={tab}
        onChange={setTab}
        options={[
          { value: "overview", label: t("cprofile.tab.overview") },
          { value: "visits", label: t("cprofile.tab.visits") },
          { value: "purchases", label: t("cprofile.tab.purchases") },
        ]}
      />
      <div className="bq-clients-fprofile-body">{tab === "overview" ? overview : tab === "visits" ? visitsTab : purchasesTab}</div>

      <ClientEditSheet open={editing} client={client} onClose={() => setEditing(false)} />
      <ConfirmSheet
        open={deleting}
        onClose={() => setDeleting(false)}
        kicker={t("clients.delete.kicker")}
        title={t("clients.delete.title", { name: client.name })}
        sub={t("clients.delete.sub")}
        confirmLabel={t("clients.delete.confirm")}
        cancelLabel={t("common.cancel")}
        danger
        onConfirm={async () => {
          await deleteClient(client.id);
          navigate("/clients", { replace: true });
        }}
      />
    </div>
  );
}
