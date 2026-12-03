import { cx } from "../../../design-system/cx";
import { useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../../shared/session/auth";
import { useSetHeader } from "../../../shared/screen/header";
import { useDeskClients } from "./hooks/useDesk";
import { useFrontDeskSummary, useQuickCheckIn } from "./hooks/useCheckIn";
import { useTodaysClasses } from "./hooks/useSchedule";
import { useFrontDeskCatalog, useSellableCoaches } from "./hooks/useMembers";
import { needsAttention, todaysClasses, type ClassState } from "../domain/home";
import { timeAgo } from "../domain/checkIn";
import { HomeAvatar } from "../../../shared/components/HomeAvatar";
import { Avatar } from "../../../design-system/components/Avatar";
import { Button } from "../../../design-system/components/Button";
import { Card } from "../../../design-system/components/Card";
import { EmptyState } from "../../../design-system/components/EmptyState";
import { ErrorBanner } from "../../../design-system/components/ErrorBanner";
import { Icon, type IconName } from "../../../design-system/components/Icon";
import { KpiTile } from "../../../design-system/components/KpiTile";
import { listRowClass } from "../../../design-system/components/ListRow";
import { SectionHeader } from "../../../design-system/components/SectionHeader";
import { Sheet } from "../../../design-system/components/Sheet";
import { SheetHeading } from "../../../design-system/components/SheetHeading";
import { Spinner } from "../../../design-system/components/Spinner";
import { Tag, type Tone } from "../../../design-system/components/Tag";
import { useIsMobile } from "../../../design-system/hooks/useIsMobile";
import { SectionLink } from "./shared";
import { SearchField } from "../../../design-system/components/SearchField";
import { ClientPicker } from "../../../shared/components/ClientPicker";
import { PlanPill } from "../../../shared/components/PlanPill";
import { planSummary, matchesClient, deskStatus } from "../../../shared/domain/deskStatus";
import { useCurrentLocation } from "../../../shared/session/locations";
import { NewClientModal } from "./NewClientModal";
import { DropIn } from "./DropIn";
import { Invitations } from "./Invitations";
import { ConfirmCheckInSheet } from "./CheckIn";
import { ClientSheet } from "./members/ClientSheet";
import { ClassRosterSheet } from "../../../shared/classes/ClassRosterSheet";
import { timeLabel, pad } from "../../../shared/classes/classTime";
import type { ClientWithPackage, GymClass } from "../../../shared/types";
import { useNow } from "../../../shared/hooks/useNow";
import "./FrontDeskHome.css";

type Modal = "new" | "dropin" | "invite" | "renew";

// Same weight, same size: the three jobs the desk does besides checking in
// (checking in is the search field above).
const ACTIONS: { key: Modal; label: string; icon: IconName }[] = [
  { key: "dropin", label: "Drop-in pass", icon: "ticket" },
  { key: "invite", label: "Guest invitation", icon: "gift" },
  { key: "renew", label: "Renew plan", icon: "tag" },
];

const CLASS_TAG: Record<Exclude<ClassState, null>, { label: string; tone: Tone }> = {
  now: { label: "NOW", tone: "paid" },
  next: { label: "NEXT", tone: "primary" },
  done: { label: "DONE", tone: "neutral" },
};

const clockOf = (iso: string) => {
  const d = new Date(iso);
  return timeLabel(`${pad(d.getHours())}:${pad(d.getMinutes())}`);
};

export function FrontDeskHome() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const { data } = useFrontDeskSummary();
  const [modal, setModal] = useState<Modal | null>(null);
  const [walkIn, setWalkIn] = useState(false);
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<ClientWithPackage | null>(null);
  const [roster, setRoster] = useState<GymClass | null>(null);
  const [renewFor, setRenewFor] = useState<ClientWithPackage | null>(null);
  const clients = useDeskClients();
  const classes = useTodaysClasses();
  const { planTypes, series, bundleTypes } = useFrontDeskCatalog();
  const coaches = useSellableCoaches();
  const { current: here } = useCurrentLocation();
  // Check-ins made straight from the search results (one tap, no sheet).
  const { results: quick, checkIn: quickCheckIn } = useQuickCheckIn(here?.id, (left) => (left ? `Checked in · ${left.left} of ${left.total} left` : "Checked in"));
  const matches = useMemo(() => (clients.data?.clients ?? []).filter((c) => matchesClient(c, query)).slice(0, 6), [clients.data, query]);
  const now = useNow();
  const today = useMemo(() => todaysClasses(classes.data?.classes ?? [], now), [classes.data, now]);
  const attention = useMemo(() => needsAttention(clients.data?.clients ?? [], bundleTypes), [clients.data, bundleTypes]);
  // A check-in that turns out to need a drop-in hands the client over to it.
  const [dropInFor, setDropInFor] = useState<{ id: string; name: string } | null>(null);
  const close = () => {
    setModal(null);
    setWalkIn(false);
    setDropInFor(null);
  };
  const openDropIn = (asWalkIn: boolean) => {
    setWalkIn(asWalkIn);
    setModal("dropin");
  };

  useSetHeader({ kicker: "FRONT DESK", title: "Today" }, []);

  if (!profile) return null;
  if (!data) return <Spinner />;

  // ---- The pieces. A phone stacks them in this order; a desktop puts them in two columns. ----

  const command = (
    <section>
      <SearchField inputRef={searchRef} value={query} onChange={setQuery} placeholder="Find a client or scan" />
      {query.trim() !== "" && (
        <Card className="bq-mt-2 bq-overflow-hidden" pad="none">
          {matches.map((c, i) => {
            const plan = planSummary(c, bundleTypes);
            const status = deskStatus(c);
            const canEnter = status.tone === "good" || status.tone === "warn" || status.tone === "pt";
            const q = quick[c.id];
            return (
              <div key={c.id} data-testid="home-result">
                <div className={listRowClass(i < matches.length - 1, "compact", "bq-frontdesk-front-desk-home-result")}>
                  <Avatar name={c.name} size={40} />
                  <button type="button" className="bq-plain bq-frontdesk-front-desk-home-result-open" onClick={() => setPicked(c)}>
                    <span className="bq-frontdesk-front-desk-home-result-name">{c.name}</span>
                    <span className="bq-frontdesk-front-desk-home-result-plan">
                      <PlanPill client={c} />
                      <span className="bq-frontdesk-front-desk-home-result-plan-title">{plan.title}</span>
                    </span>
                    {q?.state === "done" && <span className="bq-frontdesk-front-desk-home-result-note">{q.note}</span>}
                  </button>
                  {q?.state === "done" ? (
                    <span className="bq-frontdesk-front-desk-home-result-done">
                      <Icon name="check" size={18} /> Done
                    </span>
                  ) : canEnter ? (
                    <Button size="md" disabled={q?.state === "busy"} onClick={() => quickCheckIn(c)}>
                      {q?.state === "busy" ? "…" : "Check in"}
                    </Button>
                  ) : (
                    <Button variant="secondary" size="md" onClick={() => setPicked(c)}>
                      Options
                    </Button>
                  )}
                </div>
                {q?.state === "error" && (
                  <ErrorBanner text={q.text} />
                )}
              </div>
            );
          })}
          {matches.length === 0 && <EmptyState bare icon="search" title={`No one matches “${query.trim()}”`} body="Check the spelling, or search by phone number." action={{ label: "+ New client", onClick: () => setModal("new") }} />}
        </Card>
      )}
      <div className="bq-frontdesk-front-desk-home-links">
        <Button variant="quiet" size="md" onClick={() => openDropIn(true)}>
          Walk-in
        </Button>
        <Button variant="quiet" size="md" onClick={() => setModal("new")}>
          New client
        </Button>
      </div>
    </section>
  );

  const kpis = (
    <section className="bq-frontdesk-front-desk-home-kpis">
      <Link className="bq-frontdesk-front-desk-home-kpi" to="/activity?show=checkins">
        <KpiTile label="Checked in" value={data.todayCheckIns} icon="check" />
      </Link>
      <Link className="bq-frontdesk-front-desk-home-kpi" to="/activity?show=dropins">
        <KpiTile label="Drop-ins" value={data.todayDropIns} icon="ticket" />
      </Link>
      <Link className="bq-frontdesk-front-desk-home-kpi" to="/activity?show=now">
        <KpiTile label="Last 2 hours" value={data.activeNow} icon="members" />
      </Link>
    </section>
  );

  const actions = (
    <section className="bq-frontdesk-front-desk-home-actions">
      {ACTIONS.map((a) => (
        <Button key={a.key} variant="secondary" className="bq-frontdesk-front-desk-home-action" onClick={() => (a.key === "dropin" ? openDropIn(false) : setModal(a.key))}>
          <Icon name={a.icon} size={22} />
          {a.label}
        </Button>
      ))}
    </section>
  );

  // Only when there is something to look at.
  const attentionRows = [
    attention.ending > 0 ? { n: attention.ending, text: `plan${attention.ending === 1 ? "" : "s"} ending soon`, to: "/members?filter=soon", icon: "history" as IconName } : null,
    attention.expired > 0 ? { n: attention.expired, text: `expired plan${attention.expired === 1 ? "" : "s"}`, to: "/members?filter=expired", icon: "bell" as IconName } : null,
  ].filter((r): r is { n: number; text: string; to: string; icon: IconName } => r !== null);
  const attentionBlock =
    attentionRows.length > 0 ? (
      <section>
        <SectionHeader>Needs attention</SectionHeader>
        <Card className="bq-overflow-hidden" pad="none">
          {attentionRows.map((r, i) => (
            <button key={r.to} type="button" className={cx("bq-plain", listRowClass(i < attentionRows.length - 1, "compact", "bq-frontdesk-front-desk-home-attention-row"))} onClick={() => navigate(r.to)}>
              <span className="bq-frontdesk-front-desk-home-attention-icon">
                <Icon name={r.icon} size={18} />
              </span>
              <span className="bq-grow">
                <span className="bq-frontdesk-front-desk-home-attention-count">{r.n}</span> {r.text}
              </span>
              <Icon name="chevron-right" size={16} />
            </button>
          ))}
        </Card>
      </section>
    ) : null;

  const classesBlock = (
    <section>
      <SectionHeader right={<SectionLink onClick={() => navigate("/bookings")}>All bookings</SectionLink>}>Today's classes</SectionHeader>
      <Card className="bq-overflow-hidden" pad="none">
        {today.map(({ cls, state }, i) => (
          <button key={cls.id} type="button" className={cx("bq-plain", listRowClass(i < today.length - 1, "compact", "bq-frontdesk-front-desk-home-class-row"))} onClick={() => setRoster(cls)} data-state={state ?? undefined}>
            <span className="bq-frontdesk-front-desk-home-class-time tabular">{clockOf(cls.startsAt)}</span>
            <span className="bq-grow">
              <span className="bq-frontdesk-front-desk-home-class-title">{cls.title}</span>
              <span className="bq-frontdesk-front-desk-home-class-booked">{(cls.bookedCount ?? 0) === 0 ? "No one booked" : `${cls.bookedCount} booked`}</span>
            </span>
            {state && <Tag tone={CLASS_TAG[state].tone}>{CLASS_TAG[state].label}</Tag>}
            <Icon name="chevron-right" size={16} />
          </button>
        ))}
        {today.length === 0 && <EmptyState bare icon="calendar" title="No classes today" body="Classes show up here as they're scheduled." action={{ label: "Open full calendar", onClick: () => navigate("/bookings") }} />}
      </Card>
    </section>
  );

  const recentBlock = (
    <section>
      <SectionHeader right={<SectionLink onClick={() => navigate("/activity")}>Full activity &amp; logs</SectionLink>}>Recent activity</SectionHeader>
      <Card className="bq-overflow-hidden" pad="none">
        {data.recent.slice(0, 5).map((r, i, all) => (
          <div key={r.id} className={listRowClass(i < all.length - 1, "compact")}>
            <Avatar name={r.name} size={36} />
            <div className="bq-grow">
              <div className="bq-frontdesk-front-desk-home-recent-name">{r.name}</div>
              <div className="bq-frontdesk-front-desk-home-recent-what">{r.detail}</div>
            </div>
            <span className="bq-frontdesk-front-desk-home-recent-time">{timeAgo(r.at, now)}</span>
          </div>
        ))}
        {data.recent.length === 0 && (
          <EmptyState bare icon="inbox" title="Nothing yet today" body="Check-ins and drop-ins show up here as they happen." action={{ label: "Find a client", onClick: () => searchRef.current?.focus() }} />
        )}
      </Card>
    </section>
  );

  return (
    <div>
      <HomeAvatar name={profile.name} avatarUrl={profile.avatarUrl} greeting={`Hi, ${profile.name.split(" ")[0]}`} />

      {isMobile ? (
        <div className="bq-frontdesk-front-desk-home-stack">
          {command}
          {kpis}
          {actions}
          {attentionBlock}
          {classesBlock}
          {recentBlock}
        </div>
      ) : (
        <div className="bq-frontdesk-front-desk-home-columns">
          <div className="bq-frontdesk-front-desk-home-left">
            {command}
            {actions}
            {classesBlock}
          </div>
          <div className="bq-frontdesk-front-desk-home-rail">
            {kpis}
            {attentionBlock}
            {recentBlock}
          </div>
        </div>
      )}

      <Sheet open={modal === "dropin"} onClose={close}>
        <SheetHeading title="Drop-In" />
        <DropIn embedded initialClient={dropInFor} initialMode={walkIn ? "walkin" : "class"} />
      </Sheet>
      <Sheet open={modal === "invite"} onClose={close}>
        <SheetHeading title="Guest invitation" />
        <Invitations embedded onCreateClient={() => setModal("new")} />
      </Sheet>
      <Sheet open={modal === "renew"} onClose={close}>
        <SheetHeading title="Renew plan" />
        <ClientPicker
          clients={clients.data?.clients ?? []}
          onCreate={() => setModal("new")}
          onPick={(c) => {
            setModal(null);
            setRenewFor(c);
          }}
        />
      </Sheet>
      <ClientSheet client={renewFor} startIn="sell-plan" onCheckIn={() => setRenewFor(null)} onClose={() => setRenewFor(null)} planTypes={planTypes} series={series} bundleTypes={bundleTypes} coaches={coaches} />
      <ConfirmCheckInSheet
        client={picked}
        onClose={() => {
          setPicked(null);
          setQuery("");
        }}
        onDropIn={(c) => {
          setPicked(null);
          setDropInFor({ id: c.id, name: c.name });
          setWalkIn(false);
          setModal("dropin");
        }}
      />
      <ClassRosterSheet open={roster !== null} onClose={() => setRoster(null)} classId={roster?.id ?? null} title={roster?.title ?? "Class"} onChanged={classes.refetch} />
      {modal === "new" && <NewClientModal onClose={close} />}
    </div>
  );
}
