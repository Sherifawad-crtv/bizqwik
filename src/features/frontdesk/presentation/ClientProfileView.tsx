import { useEffect, useMemo, useRef, useState } from "react";
import { Avatar } from "../../../design-system/components/Avatar";
import { Button } from "../../../design-system/components/Button";
import { CapacityBar } from "../../../design-system/components/CapacityBar";
import { Card } from "../../../design-system/components/Card";
import { EmptyState } from "../../../design-system/components/EmptyState";
import { Icon } from "../../../design-system/components/Icon";
import { IconButton } from "../../../design-system/components/IconButton";
import { ListRow } from "../../../design-system/components/ListRow";
import { Segmented } from "../../../design-system/components/Segmented";
import { Sheet } from "../../../design-system/components/Sheet";
import { SheetHeading } from "../../../design-system/components/SheetHeading";
import { SkyHeader } from "../../../design-system/components/SkyHeader";
import { Spinner } from "../../../design-system/components/Spinner";
import { StatusBadge } from "../../../design-system/components/Tag";
import { PlanPill } from "../../../shared/components/PlanPill";
import { isSoloOwner } from "../domain/members";
import { fmtDay, fmtEgp, fmtNum, fmtTime, fmtDate } from "../../../shared/i18n/format";
import { useT } from "../../../shared/i18n/t";
import { useAuth } from "../../../shared/session/auth";
import type { ClientWithPackage } from "../../../shared/types";
import { bookingsOf, eventsOf, groupByDay, historyOf, lastSale, mainAction, planFacts, relativeDay, type BookingState } from "../domain/profile";
import { ConfirmCheckInSheet } from "./CheckIn";
import { DropIn } from "./DropIn";
import { useFrontDeskCatalog, useProfileLog, useSellableCoaches } from "./hooks/useMembers";
import { ClientSheet } from "./members/ClientSheet";
import "./ClientProfileView.css";

type Tab = "overview" | "history" | "bookings";
type SheetOpen = { startIn?: "sell-plan" | "renew-package"; more?: boolean } | null;

const BOOKING_LABEL: Record<BookingState, string> = { upcoming: "Upcoming", arrived: "Arrived", "no-show": "No-show", booked: "Booked" };

/** A client's profile: the sky header (who, plan status, the actions), then Overview, History and Bookings.
 * One component for the desktop side panel (`panel`), the full page (`page`) and the phone's pushed screen (`phone`). */
export function ClientProfileView({ client, variant, onBack, onClose, onOpenFull }: { client: ClientWithPackage; variant: "panel" | "page" | "phone"; onBack?: () => void; onClose?: () => void; onOpenFull?: () => void }) {
  const t = useT();
  const { planTypes, series, bundleTypes } = useFrontDeskCatalog();
  const coaches = useSellableCoaches();
  const { profile, orgMode } = useAuth();
  const solo = isSoloOwner(profile?.role, orgMode);
  const [tab, setTab] = useState<Tab>("overview");
  const [sheet, setSheet] = useState<SheetOpen>(null);
  const [checkInFor, setCheckInFor] = useState<ClientWithPackage | null>(null);
  const [dropInFor, setDropInFor] = useState<{ id: string; name: string } | null>(null);
  const { log, classes, loading, failed, retry } = useProfileLog(client.id);

  const facts = planFacts(client, bundleTypes);
  const action = mainAction(client);
  const pkgActive = client.currentPackage?.status === "active";
  const coachName = coaches.find((c) => c.id === client.assignedCoachId)?.name ?? null;
  const events = useMemo(() => (log ? eventsOf(client, log) : []), [client, log]);
  const history = useMemo(() => historyOf(events), [events]);
  const bookings = useMemo(() => bookingsOf(events, classes), [events, classes]);
  const sale = useMemo(() => lastSale(events), [events]);

  // Phone: once the header has scrolled away, a slim bar keeps the name and the main action in reach.
  const heroEnd = useRef<HTMLDivElement>(null);
  const [condensed, setCondensed] = useState(false);
  useEffect(() => {
    const el = heroEnd.current;
    if (!el || variant !== "phone") return;
    const io = new IntersectionObserver(([e]) => setCondensed(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, [variant]);

  const doMain = () => {
    if (action === "check-in") return setCheckInFor(client);
    if (action === "renew") return setSheet(client.groupPlan ? { more: true } : { startIn: "sell-plan" });
    setSheet({ startIn: "sell-plan" });
  };
  const mainLabel = action === "check-in" ? "Check in" : action === "renew" ? "Renew" : "Sell a plan";
  const canCheckInToo = action === "renew" && facts.tone === "active";

  const dayLabel = (day: string) => {
    const r = relativeDay(day);
    return r === "today" ? t("Today") : r === "yesterday" ? t("Yesterday") : fmtDay(day);
  };

  const hero = (
    <SkyHeader tone={facts.muted ? "muted" : "brand"} className="bq-frontdesk-client-profile-hero">
      <div className="bq-frontdesk-client-profile-topbar">
        {variant === "panel" ? (
          <>
            <IconButton tone="glass" icon="close" label={t("Close")} onClick={onClose} />
            <Button variant="glass" size="md" onClick={onOpenFull}>
              {t("Open full profile")}
            </Button>
          </>
        ) : (
          <IconButton tone="glass" icon="chevron-left" label={t("Back")} className="bq-flip-rtl" onClick={onBack} />
        )}
      </div>
      <div className="bq-frontdesk-client-profile-identity">
        <Avatar name={client.name} size={64} />
        <div className="bq-frontdesk-client-profile-who">
          <h1 className="bq-frontdesk-client-profile-name">{client.name}</h1>
          {client.phone && (
            <bdi dir="ltr" className="bq-frontdesk-client-profile-phone">
              {client.phone}
            </bdi>
          )}
        </div>
      </div>
      <div className="bq-frontdesk-client-profile-chips">
        <PlanPill client={client} />
        {coachName && !solo && (
          <span className="bq-glass-chip">
            {t("Coach")}: <bdi>{coachName}</bdi>
          </span>
        )}
      </div>
      <div className="bq-frontdesk-client-profile-actions">
        <Button variant="onSky" size="lg" className="bq-frontdesk-client-profile-main" onClick={doMain}>
          {t(mainLabel)}
        </Button>
        {canCheckInToo && (
          <Button variant="glass" size="lg" onClick={() => setCheckInFor(client)}>
            {t("Check in")}
          </Button>
        )}
        {!pkgActive && (
          <Button variant="glass" size="lg" onClick={() => setSheet({ startIn: "renew-package" })}>
            {t("Sell PT")}
          </Button>
        )}
        {client.phone && <IconButton tone="glass" icon="phone" label={t("Call")} size={20} onClick={() => (window.location.href = `tel:${client.phone}`)} />}
        <IconButton tone="glass" icon="menu" label={t("More")} size={20} onClick={() => setSheet({})} />
      </div>
      <div ref={heroEnd} aria-hidden />
    </SkyHeader>
  );

  const planCard = (
    <Card className="bq-frontdesk-client-profile-plan" data-muted={facts.muted || undefined}>
      <div className="bq-frontdesk-client-profile-plan-head">
        <div className="bq-frontdesk-client-profile-plan-title">{facts.title}</div>
        <PlanPill client={client} />
      </div>
      {facts.big !== null && facts.bigLabel && (
        <div className="bq-frontdesk-client-profile-plan-figure">
          <span className="bq-stat-xl">{fmtNum(facts.big)}</span>
          <span className="bq-frontdesk-client-profile-plan-unit">{t(facts.bigLabel)}</span>
        </div>
      )}
      {facts.left !== undefined && <CapacityBar value={facts.left} tone={facts.ending ? "warning" : "primary"} label={t("Plan left")} />}
      {(facts.startsAt || facts.endsAt) && (
        <div className="bq-frontdesk-client-profile-plan-dates">
          <span>{facts.startsAt ? `${t("Started")} ${fmtDay(facts.startsAt)}` : ""}</span>
          <span>{facts.endsAt ? `${facts.muted ? t("Ended") : t("Ends")} ${fmtDay(facts.endsAt)}` : ""}</span>
        </div>
      )}
      {facts.tone === "none" && <div className="bq-frontdesk-client-profile-plan-note">{t("Sell them a plan to check them in.")}</div>}
    </Card>
  );

  const details = [
    coachName && !solo ? [t("Coach"), coachName] : null,
    sale && sale.paid != null ? [t("Paid"), fmtEgp(sale.paid)] : null,
    sale ? [t("Bought"), fmtDay(sale.at)] : null,
    sale?.by ? [t("Sold by"), sale.by] : null,
  ].filter((x): x is string[] => !!x);

  const detailsCard = details.length > 0 && (
    <Card pad="none" clip>
      {details.map(([k, v], i) => (
        <ListRow key={k} density="compact" divider={i < details.length - 1}>
          <span className="bq-frontdesk-client-profile-detail-key">{k}</span>
          <span className="bq-frontdesk-client-profile-detail-value">{v}</span>
        </ListRow>
      ))}
    </Card>
  );

  const waiting = loading ? (
    <Spinner />
  ) : failed ? (
    <EmptyState bare icon="warning" title={t("Couldn't load history")} action={{ label: t("Try again"), onClick: retry }} />
  ) : null;

  const historyList =
    waiting ??
    (history.length === 0 ? (
      <EmptyState bare icon="history" title={t("Nothing here yet")} body={t("History shows up here as things happen.")} />
    ) : (
      <div className="bq-frontdesk-client-profile-history">
        {groupByDay(history).map((g) => (
          <section key={g.day} className="bq-frontdesk-client-profile-day">
            <h2 className="bq-frontdesk-client-profile-day-title">{dayLabel(g.day)}</h2>
            <Card pad="none" clip>
              {g.items.map((h, i) => (
                <ListRow key={h.id} density="compact" divider={i < g.items.length - 1}>
                  <span className="bq-frontdesk-client-profile-kind" data-kind={h.kind}>
                    <Icon name={h.kind === "checkin" ? "check" : h.kind === "points" ? "star" : h.kind === "class" ? "calendar" : h.kind === "sale" ? "cart" : h.kind === "refund" ? "undo" : "wallet"} size={18} />
                  </span>
                  <div className="bq-grow bq-min-w-0">
                    <div className="bq-frontdesk-client-profile-event">{h.subject ? `${t(h.label)} · ${h.subject}` : t(h.label)}</div>
                    <div className="bq-frontdesk-client-profile-event-meta">
                      {fmtTime(h.at)}
                      {h.staff ? ` · ${t("by {name}", { name: h.staff })}` : ""}
                    </div>
                  </div>
                  {h.amount && (
                    <span className="bq-frontdesk-client-profile-amount" data-sign={h.amount.value < 0 ? "minus" : "plus"}>
                      {h.amount.unit === "pts" ? `+${fmtNum(h.amount.value)} ${t("pts")}` : h.amount.value < 0 ? `−${fmtEgp(Math.abs(h.amount.value))}` : fmtEgp(h.amount.value)}
                    </span>
                  )}
                </ListRow>
              ))}
            </Card>
          </section>
        ))}
        <p className="bq-frontdesk-client-profile-foot">{t("Showing the latest events from the activity log.")}</p>
      </div>
    ));

  const bookingList =
    waiting ??
    (bookings.length === 0 ? (
      <EmptyState bare icon="calendar" title={t("No bookings yet")} body={t("Class bookings show up here.")} />
    ) : (
      <Card pad="none" clip>
        {bookings.map((b, i) => (
          <ListRow key={b.id} density="compact" divider={i < bookings.length - 1}>
            <div className="bq-grow bq-min-w-0">
              <div className="bq-frontdesk-client-profile-event">{b.title}</div>
              <div className="bq-frontdesk-client-profile-event-meta">
                {fmtDate(b.startsAt)} · {fmtTime(b.startsAt)}
              </div>
            </div>
            <StatusBadge tone={b.state === "arrived" ? "paid" : b.state === "no-show" ? "danger" : b.state === "upcoming" ? "primary" : "neutral"}>{t(BOOKING_LABEL[b.state])}</StatusBadge>
          </ListRow>
        ))}
      </Card>
    ));

  const sheets = (
    <>
      <ConfirmCheckInSheet
        client={checkInFor}
        onClose={() => setCheckInFor(null)}
        onDropIn={(c) => {
          setCheckInFor(null);
          setDropInFor({ id: c.id, name: c.name });
        }}
      />
      <Sheet open={!!dropInFor} onClose={() => setDropInFor(null)}>
        <SheetHeading kicker="FRONT DESK" title="Drop-In" />
        <DropIn embedded initialClient={dropInFor} />
      </Sheet>
      <ClientSheet
        client={sheet ? client : null}
        startIn={sheet?.startIn}
        startMore={sheet?.more}
        fromProfile
        onClose={() => setSheet(null)}
        onCheckIn={(c) => {
          setSheet(null);
          setCheckInFor(c);
        }}
        planTypes={planTypes}
        series={series}
        bundleTypes={bundleTypes}
        coaches={coaches}
      />
    </>
  );

  return (
    <div className="bq-frontdesk-client-profile" data-variant={variant}>
      {variant === "phone" && (
        <div className="bq-frontdesk-client-profile-condensed-anchor">
        <div className="bq-frontdesk-client-profile-condensed" data-on={condensed || undefined} aria-hidden={!condensed || undefined} inert={!condensed}>
          <IconButton tone="glass" icon="chevron-left" label={t("Back")} className="bq-flip-rtl" onClick={onBack} />
          <span className="bq-frontdesk-client-profile-condensed-name">{client.name}</span>
          <Button variant="onSky" size="md" onClick={doMain}>
            {t(mainLabel)}
          </Button>
        </div>
        </div>
      )}
      {hero}
      <div className="bq-frontdesk-client-profile-body">
        <Segmented<Tab>
          value={tab}
          onChange={setTab}
          options={[
            { value: "overview", label: t("Overview") },
            { value: "history", label: t("History") },
            { value: "bookings", label: t("Bookings") },
          ]}
        />
        {tab === "overview" && (
          <div className="bq-frontdesk-client-profile-overview">
            {planCard}
            {detailsCard}
          </div>
        )}
        {tab === "history" && historyList}
        {tab === "bookings" && bookingList}
      </div>
      {sheets}
    </div>
  );
}
