import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSticky } from "../../../design-system/hooks/useSticky";
import { useSetHeader } from "../../../shared/screen/header";
import { Card } from "../../../design-system/components/Card";
import { ConfirmSheet } from "../../../design-system/components/ConfirmSheet";
import { EmptyState } from "../../../design-system/components/EmptyState";
import { Icon } from "../../../design-system/components/Icon";
import { IconButton } from "../../../design-system/components/IconButton";
import { RowMenu } from "../../../design-system/components/RowMenu";
import { Segmented } from "../../../design-system/components/Segmented";
import { Spinner } from "../../../design-system/components/Spinner";
import { numberLocale } from "../../../design-system/format";
import { useLatch } from "../../../shared/hooks/useLatch";
import { useNow } from "../../../shared/hooks/useNow";
import { fmt } from "../../../shared/format";
import { timeLabel } from "../../../shared/classes/classTime";
import { SeriesSheet } from "../../../shared/classes/SeriesSheet";
import { LocationPill, useCurrentLocation, useLocations } from "../../../shared/session/locations";
import { useT } from "../../../shared/i18n/i18n";
import type { BundleType, ClassSeries, GroupPlanType, GroupPlanTypeKind } from "../../../shared/types";
import { NO_EXPIRY_DAYS, activeClasses, bundlesOnSale, endedClasses, plansOnSale } from "../domain/catalog";
import { WEEKDAY_ORDER } from "../../../shared/classes/classTime";
import { bundlesHeld, nextSessionOf, perSession, plansHeld } from "../domain/founderCatalog";
import { BundleSheet } from "./BundlesPanel";
import { PlanTypeSheet } from "./Plans";
import { useBundleActions, useBundleTypes, useCatalogHere, useClassSeries, usePlanActions, usePlanTypes } from "./hooks/useCatalog";
import { useCatalogFacts } from "./hooks/useFounderCatalog";
import "./FounderCatalog.css";

type Tab = "classes" | "plans" | "pt";

const weekdayName = (d: number) => new Date(2024, 0, 7 + d).toLocaleDateString(numberLocale(), { weekday: "short" });

/** The founder's catalog: what the gym sells, as cards. Classes (with their next session and monthly
 * clients), plans (with who holds them) and PT bundles (with the price of one session). */
export function FounderCatalog() {
  const { t, egp } = useT();
  const navigate = useNavigate();
  const now = useNow();
  const [tab, setTab] = useSticky<Tab>("catalogTab", "classes", { valid: (v) => ["classes", "plans", "pt"].includes(v) });
  useSetHeader({ kicker: t("catalog.kicker"), title: t("catalog.title") }, [t]);
  const { ready } = useCurrentLocation();
  const locations = useLocations();
  const here = useCatalogHere();

  const series = useClassSeries();
  const planTypes = usePlanTypes();
  const bundleTypes = useBundleTypes();
  const facts = useCatalogFacts();
  const { remove: removePlan } = usePlanActions();
  const { remove: removeBundle } = useBundleActions();

  const [editingClass, setEditingClass] = useState<ClassSeries | "new" | null>(null);
  const [editingPlan, setEditingPlan] = useState<{ kind: GroupPlanTypeKind; planType: GroupPlanType | null } | null>(null);
  const [editingBundle, setEditingBundle] = useState<BundleType | "new" | null>(null);
  const [deletingPlan, setDeletingPlan] = useState<GroupPlanType | null>(null);
  const [deletingBundle, setDeletingBundle] = useState<BundleType | null>(null);
  const planShown = useLatch(deletingPlan);
  const bundleShown = useLatch(deletingBundle);

  if (!ready || !series || !planTypes || !bundleTypes) return <Spinner />;

  const add = () => (tab === "classes" ? setEditingClass("new") : tab === "plans" ? setEditingPlan({ kind: "membership", planType: null }) : setEditingBundle("new"));
  const addLabel = tab === "classes" ? t("catalog.add.class") : tab === "plans" ? t("catalog.add.membership") : t("catalog.add.pt");

  const days = (d: number[]) => (d.length === 7 ? t("catalog.class.every") : WEEKDAY_ORDER.filter((x) => d.includes(x)).map(weekdayName).join(" · "));
  const when = (iso: string) => {
    const d = new Date(iso);
    return `${d.toLocaleDateString(numberLocale(), { weekday: "short", day: "numeric", month: "short" })} · ${timeLabel(`${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`)}`;
  };

  const classCard = (s: ClassSeries, ended = false) => {
    const next = facts ? nextSessionOf(facts.sessions, s.id, now) : null;
    return (
      <Card key={s.id} className="bq-catalog-founder-card" data-ended={ended ? "" : undefined} data-testid="class-card">
        <div className="bq-catalog-founder-card-top">
          <div className="bq-grow bq-min-w-0">
            <div className="bq-catalog-founder-card-title">{s.title} <LocationPill locations={locations} id={s.locationId} /></div>
            <div className="bq-note">{days(s.weekdays)} · {timeLabel(s.startTime)} · {t("catalog.class.min", { count: s.durationMin })}</div>
          </div>
          {!ended && <RowMenu label={s.title} items={[{ label: t("catalog.class.edit"), icon: "pencil", onClick: () => setEditingClass(s) }]} />}
        </div>
        <div className="bq-catalog-founder-prices">
          <div><span className="bq-label">{t("catalog.class.dropIn")}</span><b className="tabular">{egp(s.dropInPrice)}</b></div>
          <div><span className="bq-label">{t("catalog.class.monthly")}</span><b className="tabular">{egp(s.monthlyPrice)}</b></div>
        </div>
        {!ended && (
          <div className="bq-catalog-founder-card-foot">
            <span>{next ? t("catalog.class.next", { when: when(next.startsAt) }) : t("catalog.class.noNext")}</span>
            <span>{t("catalog.class.onMonthly", { count: s.activeMonthlySubscribers ?? 0 })}</span>
          </div>
        )}
      </Card>
    );
  };

  const planCard = (p: GroupPlanType) => (
    <Card key={p.id} className="bq-catalog-founder-card" data-testid="plan-card">
      <div className="bq-catalog-founder-card-top">
        <div className="bq-grow bq-min-w-0">
          <div className="bq-catalog-founder-card-title">{p.name} <LocationPill locations={locations} id={p.locationId} /></div>
          <div className="bq-note">
            {p.kind === "bundle" ? t("catalog.plan.classes", { count: p.credits ?? 0 }) : t("catalog.plan.allClasses")} · {t("catalog.plan.months", { count: p.durationMonths })}
          </div>
        </div>
        <RowMenu label={p.name} items={[{ label: t("catalog.plan.edit"), icon: "pencil", onClick: () => setEditingPlan({ kind: p.kind, planType: p }) }, { label: t("catalog.plan.delete"), icon: "trash", danger: true, onClick: () => setDeletingPlan(p) }]} />
      </div>
      <div className="bq-catalog-founder-card-foot">
        <b className="tabular">{egp(p.price)}</b>
        <span>{t("catalog.plan.holders", { count: facts ? (plansHeld(facts.clients).get(p.id) ?? 0) : 0 })}</span>
      </div>
    </Card>
  );

  const bundleCard = (b: BundleType) => (
    <Card key={b.id} className="bq-catalog-founder-card" data-testid="pt-card">
      <div className="bq-catalog-founder-card-top">
        <div className="bq-grow bq-min-w-0">
          <div className="bq-catalog-founder-card-title">{b.name} <LocationPill locations={locations} id={b.locationId} /></div>
          <div className="bq-note">
            {t("catalog.pt.sessions", { count: b.sessionsIncluded })} · {b.expiryDays >= NO_EXPIRY_DAYS ? t("catalog.pt.noExpiry") : t("catalog.pt.days", { count: b.expiryDays })}
          </div>
        </div>
        <RowMenu label={b.name} items={[{ label: t("catalog.pt.edit"), icon: "pencil", onClick: () => setEditingBundle(b) }, { label: t("catalog.pt.delete"), icon: "trash", danger: true, onClick: () => setDeletingBundle(b) }]} />
      </div>
      <div className="bq-catalog-founder-card-foot">
        <b className="tabular">{egp(b.price)}</b>
        <span>{t("catalog.pt.perSession", { price: egp(perSession(b.price, b.sessionsIncluded)) })}</span>
        <span>{t("catalog.plan.holders", { count: facts ? (bundlesHeld(facts.clients).get(b.id) ?? 0) : 0 })}</span>
      </div>
    </Card>
  );

  const active = activeClasses(series, here);
  const ended = endedClasses(series);
  const memberships = plansOnSale(planTypes, "membership", here);
  const bundles = plansOnSale(planTypes, "bundle", here);
  const pt = bundlesOnSale(bundleTypes, here);

  return (
    <div className="bq-catalog-founder">
      <div className="bq-catalog-founder-top">
        <h1 className="bq-text-large-title bq-catalog-founder-title">{t("catalog.title")}</h1>
        <span className="bq-catalog-founder-add"><IconButton icon="plus" tone="neutral" size={20} label={addLabel} onClick={add} /></span>
      </div>
      <div className="bq-catalog-founder-tabs">
      <Segmented<Tab>
        value={tab}
        onChange={setTab}
        options={[
          { value: "classes", label: t("catalog.tab.classes") },
          { value: "plans", label: t("catalog.tab.plans") },
          { value: "pt", label: t("catalog.tab.pt") },
        ]}
      />
      </div>

      <div key={tab} className="bq-rise bq-catalog-founder-body">
        {tab === "classes" && (
          <>
            {active.length === 0 ? <EmptyState icon="calendar" title={t("catalog.class.empty")} action={{ label: t("catalog.add.class"), onClick: () => setEditingClass("new") }} /> : <div className="bq-catalog-founder-grid">{active.map((s) => classCard(s))}</div>}
            <button type="button" className="bq-scale bq-card bq-catalog-founder-link" onClick={() => navigate("/classes")}>
              <span className="bq-catalog-founder-link-icon"><Icon name="calendar" size={20} /></span>
              <span className="bq-grow">
                <span className="bq-catalog-founder-card-title">{t("catalog.sessionsLink")}</span>
                <span className="bq-note bq-block">{t("catalog.sessionsLink.sub")}</span>
              </span>
              <span className="bq-catalog-founder-chevron"><Icon name="chevron-right" size={18} /></span>
            </button>
            {ended.length > 0 && (
              <>
                <div className="bq-label">{t("catalog.ended")} · {fmt(ended.length)}</div>
                <div className="bq-catalog-founder-grid">{ended.map((s) => classCard(s, true))}</div>
              </>
            )}
          </>
        )}
        {tab === "plans" && (
          <>
            <div className="bq-label">{t("catalog.plan.memberships")}</div>
            {memberships.length === 0 ? <div className="bq-note">{t("catalog.plan.empty")}</div> : <div className="bq-catalog-founder-grid">{memberships.map(planCard)}</div>}
            <div className="bq-label">{t("catalog.plan.bundles")}</div>
            {bundles.length === 0 ? <div className="bq-note">{t("catalog.plan.empty")}</div> : <div className="bq-catalog-founder-grid">{bundles.map(planCard)}</div>}
            <button type="button" className="bq-plain bq-catalog-founder-text-link" onClick={() => setEditingPlan({ kind: "bundle", planType: null })}>+ {t("catalog.add.bundle")}</button>
          </>
        )}
        {tab === "pt" && (pt.length === 0 ? <EmptyState icon="coaches" title={t("catalog.pt.empty")} action={{ label: t("catalog.add.pt"), onClick: () => setEditingBundle("new") }} /> : <div className="bq-catalog-founder-grid">{pt.map(bundleCard)}</div>)}
      </div>

      <SeriesSheet open={editingClass !== null} series={editingClass === "new" ? null : editingClass} onClose={() => setEditingClass(null)} />
      <PlanTypeSheet open={editingPlan !== null} kind={editingPlan?.kind ?? "membership"} planType={editingPlan?.planType ?? null} onClose={() => setEditingPlan(null)} />
      <BundleSheet open={editingBundle !== null} bundleType={editingBundle === "new" ? null : editingBundle} onClose={() => setEditingBundle(null)} />
      {planShown && (
        <ConfirmSheet open={!!deletingPlan} onClose={() => setDeletingPlan(null)} kicker={t("catalog.plan.deleteKicker")} title={t("catalog.plan.deleteTitle", { name: planShown.name })} sub={t("catalog.plan.deleteSub")} confirmLabel={t("catalog.plan.deleteConfirm")} cancelLabel={t("common.cancel")} danger onConfirm={async () => { await removePlan(planShown.id); }} />
      )}
      {bundleShown && (
        <ConfirmSheet open={!!deletingBundle} onClose={() => setDeletingBundle(null)} kicker={t("catalog.pt.deleteKicker")} title={t("catalog.plan.deleteTitle", { name: bundleShown.name })} sub={t("catalog.plan.deleteSub")} confirmLabel={t("catalog.pt.delete")} cancelLabel={t("common.cancel")} danger onConfirm={async () => { await removeBundle(bundleShown.id); }} />
      )}
    </div>
  );
}
