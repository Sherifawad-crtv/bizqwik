import { cx } from "../../../design-system/cx";
import { EmptyState } from "../../../design-system/components/EmptyState";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../shared/session/auth";
import { useSetHeader } from "../../../shared/screen/header";
import { useDeskClients } from "./hooks/useDesk";
import { useFrontDeskSummary, useQuickCheckIn, useUpcomingClasses } from "./hooks/useCheckIn";
import { nextClasses, timeAgo } from "../domain/checkIn";
import { HomeAvatar } from "../../../shared/components/HomeAvatar";
import { Icon, type IconName } from "../../../design-system/components/Icon";
import { Spinner } from "../../../design-system/components/Spinner";
import { Sheet } from "../../../design-system/components/Sheet";
import { SectionLink, SearchField } from "./shared";
import { SheetHeading } from "../../../design-system/components/SheetHeading";
import { PlanPill } from "../../../shared/components/PlanPill";
import { Card } from "../../../design-system/components/Card";
import { SectionHeader } from "../../../design-system/components/SectionHeader";
import { planSummary, matchesClient, deskStatus } from "../../../shared/domain/deskStatus";
import { useCurrentLocation } from "../../../shared/session/locations";
import { NewClientModal } from "./NewClientModal";
import { CheckIn } from "./CheckIn";
import { DropIn } from "./DropIn";
import { Invitations } from "./Invitations";
import { ConfirmCheckInSheet } from "./CheckIn";
import { useFrontDeskCatalog } from "./hooks/useMembers";
import { ClassRosterSheet } from "../../../shared/classes/ClassRosterSheet";
import { timeLabel, pad } from "../../../shared/classes/classTime";
import type { ClientWithPackage, GymClass } from "../../../shared/types";
import { useNow } from "../../../shared/hooks/useNow";
import "./FrontDeskHome.css";

type Modal = "checkin" | "new" | "dropin" | "invite";

// Each one opens right here as a modal; the bottom tabs are for going to a page.
const ACTIONS: { key: Modal; label: string; icon: IconName; primary?: boolean }[] = [
  { key: "new", label: "New client", icon: "user-plus" },
  { key: "dropin", label: "Drop-in pass", icon: "ticket" },
  { key: "invite", label: "Guest invitation", icon: "gift" },
];

const clockOf = (iso: string) => {
  const d = new Date(iso);
  return timeLabel(`${pad(d.getHours())}:${pad(d.getMinutes())}`);
};

export function FrontDeskHome() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const { data } = useFrontDeskSummary();
  const [modal, setModal] = useState<Modal | null>(null);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<ClientWithPackage | null>(null);
  const [roster, setRoster] = useState<GymClass | null>(null);
  const clients = useDeskClients();
  const classes = useUpcomingClasses();
  const { bundleTypes } = useFrontDeskCatalog();
  const { current: here } = useCurrentLocation();
  // Check-ins made straight from the search results (one tap, no sheet).
  const { results: quick, checkIn: quickCheckIn } = useQuickCheckIn(here?.id, (left) => (left ? `Checked in · ${left.left} of ${left.total} left` : "Checked in"));
  const matches = useMemo(() => (clients.data?.clients ?? []).filter((c) => matchesClient(c, query)).slice(0, 6), [clients.data, query]);
  // Today's next classes; once today is over, the next day that has any.
  const now = useNow();
  const { nextUp, nextDay } = useMemo(() => nextClasses(classes.data?.classes ?? [], now), [classes.data, now]);
  // A check-in that turns out to need a drop-in hands the client over to it.
  const [dropInFor, setDropInFor] = useState<{ id: string; name: string } | null>(null);
  const close = () => {
    setModal(null);
    setDropInFor(null);
  };

  useSetHeader({ kicker: "FRONT DESK", title: "Today" }, []);

  if (!profile) return null;
  if (!data) return <Spinner />;

  return (
    <div className="bq-frontdesk-front-desk-home-page">
      <HomeAvatar name={profile.name} avatarUrl={profile.avatarUrl} greeting={`Hi, ${profile.name.split(" ")[0]}`} />

      <div className="bq-frontdesk-front-desk-home-layout">
      <div className="bq-frontdesk-front-desk-home-main">
      <SearchField value={query} onChange={setQuery} placeholder="Find a client by name or phone" />
      {query.trim() !== "" && (
        <Card className="bq-mt-2 bq-overflow-hidden" pad="none">
          {matches.map((c, i) => {
            const plan = planSummary(c, bundleTypes);
            const status = deskStatus(c);
            const canEnter = status.tone === "good" || status.tone === "warn" || status.tone === "pt";
            const q = quick[c.id];
            return (
              <div className="bq-frontdesk-front-desk-home-result" key={c.id} data-testid="home-result" style={{ borderBottom: i === matches.length - 1 ? "none" : "var(--border-divider)" }}>
                <div className="bq-flex bq-items-center bq-gap-3">
                  <button
                    className="bq-scale bq-frontdesk-front-desk-home-result-open"
                    onClick={() => setPicked(c)}
                  >
                    <span className="bq-frontdesk-front-desk-home-result-name">{c.name}</span>
                    <span className="bq-flex bq-items-center bq-gap-2 bq-mt-1 bq-min-w-0">
                      <PlanPill client={c} />
                      <span className="bq-frontdesk-front-desk-home-result-plan">{plan.title}</span>
                    </span>
                  </button>
                  {q?.state === "done" ? (
                    <span className="bq-frontdesk-front-desk-home-result-done">
                      <Icon name="check" size={18} /> Done
                    </span>
                  ) : canEnter ? (
                    <button
                      className="bq-scale bq-frontdesk-front-desk-home-result-check-in"
                      disabled={q?.state === "busy"}
                      onClick={() => quickCheckIn(c)}
                      style={{ opacity: q?.state === "busy" ? 0.6 : 1 }}
                    >
                      {q?.state === "busy" ? "…" : "Check in"}
                    </button>
                  ) : (
                    <button
                      className="bq-scale bq-frontdesk-front-desk-home-result-options"
                      onClick={() => setPicked(c)}
                    >
                      Options
                    </button>
                  )}
                </div>
                {q?.state === "done" && <div className="bq-frontdesk-front-desk-home-result-note">{q.note}</div>}
                {q?.state === "error" && (
                  <div className="bq-frontdesk-front-desk-home-result-error" role="alert">
                    {q.text}
                  </div>
                )}
              </div>
            );
          })}
          {matches.length === 0 && <EmptyState bare icon="search" title={`No one matches “${query.trim()}”`} body="Check the spelling, or search by phone number." action={{ label: "+ New client", onClick: () => setModal("new") }} />}
        </Card>
      )}

      <div className="bq-frontdesk-front-desk-home-quick">
      <button
        className="bq-scale bq-frontdesk-front-desk-home-check-in-cta"
        onClick={() => setModal("checkin")}
      >
        <Icon name="check" size={24} /> Check someone in
      </button>
      <div className="bq-frontdesk-front-desk-home-actions">
        {ACTIONS.map((a) => (
          <button
            key={a.key}
            className="bq-scale bq-card bq-frontdesk-front-desk-home-action"
            onClick={() => setModal(a.key)}
          >
            <Icon name={a.icon} size={22} />
            {a.label}
          </button>
        ))}
      </div>
      </div>

      <div className="bq-frontdesk-front-desk-home-today">
        {[
          { k: "Checked in today", v: data.todayCheckIns },
          { k: "Drop-ins", v: data.todayDropIns },
          { k: "In the last 2h", v: data.activeNow },
        ].map((x) => (
          <span className="bq-frontdesk-front-desk-home-today-stat" key={x.k}>
            <b className="bq-frontdesk-front-desk-home-today-stat-value">{x.v}</b> {x.k}
          </span>
        ))}
      </div>

      </div>

      <div className="bq-frontdesk-front-desk-home-aside">
      <SectionHeader right={<SectionLink onClick={() => navigate("/bookings")}>All bookings</SectionLink>}>Next up</SectionHeader>
      <Card className="bq-overflow-hidden bq-mb-6" pad="none">
        {nextDay && nextUp.length > 0 && (
          <div className="bq-frontdesk-front-desk-home-next-day-label" data-testid="next-day-label">
            Nothing left today · {nextDay}
          </div>
        )}
        {nextUp.map((c, i) => (
          <button
            key={c.id}
            className={cx(`bq-plain bq-scale bq-listrow bq-listrow--compact ${!(i === nextUp.length - 1) ? "bq-listrow--divider" : ""}`, "bq-frontdesk-front-desk-home-next-class-row")}
            onClick={() => setRoster(c)}
          >
            <span className="bq-frontdesk-front-desk-home-next-class-time">{clockOf(c.startsAt)}</span>
            <span className="bq-grow">
              <span className="bq-frontdesk-front-desk-home-next-class-title">{c.title}</span>
              <span className="bq-frontdesk-front-desk-home-next-class-booked">{(c.bookedCount ?? 0) === 0 ? "No one booked" : `${c.bookedCount} booked`}</span>
            </span>
            <Icon name="chevron-right" size={16} />
          </button>
        ))}
        {nextUp.length === 0 && <EmptyState bare icon="calendar" title="No more classes today" body="Upcoming classes show up here." />}
      </Card>

      <SectionHeader right={<SectionLink onClick={() => navigate("/activity")}>Full activity &amp; logs</SectionLink>}>Recent activity</SectionHeader>
      <Card className="bq-overflow-hidden" pad="none">
        {data.recent.slice(0, 5).map((r, i) => (
          <div className="bq-frontdesk-front-desk-home-recent-row" key={r.id} style={{ borderBottom: i === Math.min(data.recent.length, 5) - 1 ? "none" : "1px solid var(--color-border-primary-default)" }}>
            <span className="bq-frontdesk-front-desk-home-recent-icon"
              style={{ background: r.kind === "check_in" ? "var(--color-bg-fill-status-paid-default)" : "var(--color-bg-fill-accent-default)", color: r.kind === "check_in" ? "var(--color-text-status-paid-default)" : "var(--color-bg-fill-primary-active)" }}
            >
              <Icon name={r.kind === "check_in" ? "check" : "ticket"} size={18} />
            </span>
            <div className="bq-grow">
              <div className="bq-frontdesk-front-desk-home-recent-name">{r.name}</div>
              <div className="bq-meta">{r.detail}</div>
            </div>
            <span className="bq-frontdesk-front-desk-home-recent-time">{timeAgo(r.at, now)}</span>
          </div>
        ))}
        {data.recent.length === 0 && (
          <EmptyState bare icon="inbox" title="Nothing yet today" body="Check-ins and drop-ins show up here as they happen." />
        )}
      </Card>
      </div>
      </div>

      <Sheet open={modal === "checkin"} onClose={close}>
        <SheetHeading title="Check-In" />
        <CheckIn
          embedded
          onCreateClient={() => setModal("new")}
          onDropIn={(c) => {
            setDropInFor({ id: c.id, name: c.name });
            setModal("dropin");
          }}
        />
      </Sheet>
      <Sheet open={modal === "dropin"} onClose={close}>
        <SheetHeading title="Drop-In" />
        <DropIn embedded initialClient={dropInFor} />
      </Sheet>
      <Sheet open={modal === "invite"} onClose={close}>
        <SheetHeading title="Guest invitation" />
        <Invitations embedded onCreateClient={() => setModal("new")} />
      </Sheet>
      <ConfirmCheckInSheet
        client={picked}
        onClose={() => {
          setPicked(null);
          setQuery("");
        }}
        onDropIn={(c) => {
          setPicked(null);
          setDropInFor({ id: c.id, name: c.name });
          setModal("dropin");
        }}
      />
      <ClassRosterSheet open={roster !== null} onClose={() => setRoster(null)} classId={roster?.id ?? null} title={roster?.title ?? "Class"} onChanged={classes.refetch} />
      {modal === "new" && <NewClientModal onClose={close} />}
    </div>
  );
}
