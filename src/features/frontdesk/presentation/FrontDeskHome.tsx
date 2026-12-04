import { cx } from "../../../design-system/cx";
import { useMemo, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../../shared/session/auth";
import { useSetHeader } from "../../../shared/screen/header";
import { useDeskClients } from "./hooks/useDesk";
import { useFrontDeskSummary, useQuickCheckIn } from "./hooks/useCheckIn";
import { useTodaysClasses } from "./hooks/useSchedule";
import { useFrontDeskCatalog, useSellableCoaches } from "./hooks/useMembers";
import { needsAttention, todaysClasses, type ClassState } from "../domain/home";
import { timeAgo } from "../domain/checkIn";
import { Avatar } from "../../../design-system/components/Avatar";
import { Button } from "../../../design-system/components/Button";
import { Card } from "../../../design-system/components/Card";
import { EmptyState } from "../../../design-system/components/EmptyState";
import { ErrorBanner } from "../../../design-system/components/ErrorBanner";
import { Icon, type IconName } from "../../../design-system/components/Icon";
import { SkyHeader } from "../../../design-system/components/SkyHeader";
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
import type { ClientWithPackage, GymClass } from "../../../shared/types";
import { useNow } from "../../../shared/hooks/useNow";
import { fmtLongDate, fmtNum, fmtTime } from "../../../shared/i18n/format";
import { useT } from "../../../shared/i18n/t";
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

export function FrontDeskHome() {
  const t = useT();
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

  const search = (
    <div>
      <SearchField glass inputRef={searchRef} value={query} onChange={setQuery} placeholder={t("Find a client or scan")} />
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
                      <span className="bq-frontdesk-front-desk-home-result-plan-title">{t(plan.title)}</span>
                    </span>
                    {q?.state === "done" && <span className="bq-frontdesk-front-desk-home-result-note">{q.note}</span>}
                  </button>
                  {q?.state === "done" ? (
                    <span className="bq-frontdesk-front-desk-home-result-done">
                      <Icon name="check" size={18} /> {t("Done")}
                    </span>
                  ) : canEnter ? (
                    <Button size="md" loading={q?.state === "busy"} onClick={() => quickCheckIn(c)}>
                      {t("Check in")}
                    </Button>
                  ) : (
                    <Button variant="secondary" size="md" onClick={() => setPicked(c)}>
                      {t("Options")}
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
    </div>
  );

  const first = profile.name.split(" ")[0];

  // The day's number, big and light, with the two counts that belong to it. Each is a link to the activity it counts.
  const metric = (
    <div className="bq-frontdesk-front-desk-home-metric">
      <Link className="bq-frontdesk-front-desk-home-number" to="/activity?show=checkins" aria-label={`${data.todayCheckIns} ${t("checked in today")}`}>
        <span className="bq-frontdesk-front-desk-home-number-figure tabular">{fmtNum(data.todayCheckIns)}</span>
        <span className="bq-frontdesk-front-desk-home-number-label">{t("checked in today")}</span>
      </Link>
      <div className="bq-frontdesk-front-desk-home-chips">
        <Link className="bq-glass-chip bq-hit" to="/activity?show=dropins">
          <b>{fmtNum(data.todayDropIns)}</b> {t("drop-ins")}
        </Link>
        <Link className="bq-glass-chip bq-hit" to="/activity?show=now">
          <b>{fmtNum(data.activeNow)}</b> {t("in the last 2 hours")}
        </Link>
      </div>
    </div>
  );

  // The three jobs besides checking in: equal frosted tiles.
  const actions = (
    <div className="bq-frontdesk-front-desk-home-actions">
      {ACTIONS.map((a) => (
        <Button key={a.key} variant="frost" className="bq-glass-tile bq-scale" onClick={() => (a.key === "dropin" ? openDropIn(false) : setModal(a.key))}>
          <Icon name={a.icon} size={24} />
          {t(a.label)}
        </Button>
      ))}
    </div>
  );

  const sky = (
    <SkyHeader className="bq-frontdesk-front-desk-home-sky">
      <div className="bq-frontdesk-front-desk-home-sky-top">
        <div className="bq-grow">
          <div className="bq-frontdesk-front-desk-home-date">{fmtLongDate(new Date(now))}</div>
          <h2 className="bq-frontdesk-front-desk-home-greeting">{t("Hi, {name}", { name: first })}</h2>
        </div>
        {isMobile && (
          <NavLink className="bq-flex-none bq-hit" to="/account" aria-label={t("Account")}>
            <Avatar name={profile.name} size={40} src={profile.avatarUrl} />
          </NavLink>
        )}
      </div>
      <div className="bq-frontdesk-front-desk-home-find">
        <div className="bq-frontdesk-front-desk-home-search">{search}</div>
        <div className="bq-frontdesk-front-desk-home-buttons">
          <Button variant="onSky" onClick={() => openDropIn(true)}>
            <Icon name="walk-in" size={18} />
            {t("Walk-in")}
          </Button>
          <Button variant="glass" onClick={() => setModal("new")}>
            <Icon name="user-plus" size={18} />
            {t("New client")}
          </Button>
        </div>
      </div>
      <div className="bq-frontdesk-front-desk-home-sky-bottom">
        {metric}
        {actions}
      </div>
    </SkyHeader>
  );

  // Only when there is something to look at.
  const attentionRows = [
    attention.ending > 0 ? { n: attention.ending, text: `plan${attention.ending === 1 ? "" : "s"} ending soon`, to: "/members?filter=soon", icon: "history" as IconName } : null,
    attention.expired > 0 ? { n: attention.expired, text: `expired plan${attention.expired === 1 ? "" : "s"}`, to: "/members?filter=expired", icon: "bell" as IconName } : null,
  ].filter((r): r is { n: number; text: string; to: string; icon: IconName } => r !== null);
  const attentionBlock =
    attentionRows.length > 0 ? (
      <section>
        <SectionHeader>{t("Needs attention")}</SectionHeader>
        <Card className="bq-overflow-hidden" pad="none">
          {attentionRows.map((r, i) => (
            <button key={r.to} type="button" className={cx("bq-plain", listRowClass(i < attentionRows.length - 1, "compact", "bq-frontdesk-front-desk-home-attention-row"))} onClick={() => navigate(r.to)}>
              <span className="bq-frontdesk-front-desk-home-attention-icon" data-tone={r.icon === "bell" ? "danger" : "warning"}>
                <Icon name={r.icon} size={18} />
              </span>
              <span className="bq-grow">
                <span className="bq-frontdesk-front-desk-home-attention-count">{fmtNum(r.n)}</span> {t(r.text)}
              </span>
              <Icon className="bq-flip-rtl" name="chevron-right" size={16} />
            </button>
          ))}
        </Card>
      </section>
    ) : null;

  const classesBlock = (
    <section>
      <SectionHeader right={<SectionLink onClick={() => navigate("/bookings")}>{t("All bookings")}</SectionLink>}>{t("Today's classes")}</SectionHeader>
      <Card className="bq-overflow-hidden" pad="none">
        {today.map(({ cls, state }, i) => (
          <button key={cls.id} type="button" className={cx("bq-plain", listRowClass(i < today.length - 1, "compact", "bq-frontdesk-front-desk-home-class-row"))} onClick={() => setRoster(cls)} data-state={state ?? undefined}>
            <span className="bq-frontdesk-front-desk-home-class-time tabular">{fmtTime(cls.startsAt)}</span>
            <span className="bq-grow">
              <span className="bq-frontdesk-front-desk-home-class-title">{cls.title}</span>
              <span className="bq-frontdesk-front-desk-home-class-booked">{(cls.bookedCount ?? 0) === 0 ? t("No one booked") : t(`${cls.bookedCount} booked`)}</span>
            </span>
            {state && <Tag tone={CLASS_TAG[state].tone}>{t(CLASS_TAG[state].label)}</Tag>}
            <Icon className="bq-flip-rtl" name="chevron-right" size={16} />
          </button>
        ))}
        {today.length === 0 && <EmptyState bare icon="calendar" title={t("No classes today")} body={t("Classes show up here as they're scheduled.")} action={{ label: t("Open full calendar"), onClick: () => navigate("/bookings") }} />}
      </Card>
    </section>
  );

  const recentBlock = (
    <section>
      <SectionHeader right={<SectionLink onClick={() => navigate("/activity")}>{t("Full activity & logs")}</SectionLink>}>{t("Recent activity")}</SectionHeader>
      <Card className="bq-overflow-hidden" pad="none">
        {data.recent.slice(0, 5).map((r, i, all) => (
          <div key={r.id} className={listRowClass(i < all.length - 1, "compact")}>
            <Avatar name={r.name} size={36} />
            <div className="bq-grow">
              <div className="bq-frontdesk-front-desk-home-recent-name">{r.name}</div>
              <div className="bq-frontdesk-front-desk-home-recent-what">{t(r.detail)}</div>
            </div>
            <span className="bq-frontdesk-front-desk-home-recent-time">{t(timeAgo(r.at, now))}</span>
          </div>
        ))}
        {data.recent.length === 0 && (
          <EmptyState bare icon="inbox" title={t("Nothing yet today")} body={t("Check-ins and drop-ins show up here as they happen.")} action={{ label: t("Find a client"), onClick: () => searchRef.current?.focus() }} />
        )}
      </Card>
    </section>
  );

  return (
    <div>
      {sky}

      {isMobile ? (
        <div className="bq-frontdesk-front-desk-home-stack">
          {classesBlock}
          {attentionBlock}
          {recentBlock}
        </div>
      ) : (
        <div className="bq-frontdesk-front-desk-home-columns">
          <div className="bq-frontdesk-front-desk-home-left">{classesBlock}</div>
          <div className="bq-frontdesk-front-desk-home-rail">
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
