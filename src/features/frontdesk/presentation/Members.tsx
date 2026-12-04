import { PlanRing } from "../../../design-system/components/PlanRing";
import { useT } from "../../../shared/i18n/t";
import { fmtNum } from "../../../shared/i18n/format";
import { ringOf } from "../domain/profile";
import { EmptyState } from "../../../design-system/components/EmptyState";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useSetHeader } from "../../../shared/screen/header";
import { useDeskClients } from "./hooks/useDesk";
import type { ClientWithPackage } from "../../../shared/types";
import { LocationSwitcher, atLocation, useCurrentLocation } from "../../../shared/session/locations";
import { Button } from "../../../design-system/components/Button";
import { Chip, ChipGroup } from "../../../design-system/components/Chip";
import { useIsMobile } from "../../../design-system/hooks/useIsMobile";
import { useAuth } from "../../../shared/session/auth";
import { Sheet } from "../../../design-system/components/Sheet";
import { Spinner } from "../../../design-system/components/Spinner";
import { Icon } from "../../../design-system/components/Icon";
import { useSticky } from "../../../design-system/hooks/useSticky";
import { SearchField } from "../../../design-system/components/SearchField";
import { SheetHeading } from "../../../design-system/components/SheetHeading";
import { PlanPill } from "../../../shared/components/PlanPill";
import { Card } from "../../../design-system/components/Card";
import { SectionHeader } from "../../../design-system/components/SectionHeader";
import { endingSoon, matchesClient, planSummary } from "../../../shared/domain/deskStatus";
import { ConfirmCheckInSheet } from "./CheckIn";
import { DropIn } from "./DropIn";
import { useFrontDeskCatalog, useSellableCoaches } from "./hooks/useMembers";
import { CreateClientSheet } from "./members/CreateClientSheet";
import { ClientSheet } from "./members/ClientSheet";
import { ClientTable } from "./members/ClientTable";
import { isSoloOwner } from "../domain/members";
import "./Members.css";

// The profile panel only opens on a click, so it loads then (it shares its chunk with the profile page).
const ClientProfileView = lazy(() => import("./ClientProfileView").then((m) => ({ default: m.ClientProfileView })));

export function Members() {
  const t = useT();
  useSetHeader({ kicker: t("FRONT DESK"), title: t("Clients") }, [t("Clients")]);
  const [params, setParams] = useSearchParams();
  const createRequested = params.get("new") === "1";
  const { data } = useDeskClients();
  const { planTypes, series, bundleTypes } = useFrontDeskCatalog();
  const coaches = useSellableCoaches();
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const { profile, orgMode } = useAuth();

  const [query, setQuery] = useState("");
  const [stickyFilter, setStickyFilter] = useSticky<"all" | "active" | "soon" | "expired" | "none">("memberFilter", "all", { valid: (v) => ["all", "active", "soon", "expired", "none"].includes(v) });
  // The desk home's "needs attention" rows land here already narrowed (?filter=soon).
  const urlFilter = (["active", "soon", "expired", "none"] as const).find((f) => f === params.get("filter")) ?? null;
  const filter = urlFilter ?? stickyFilter;
  const setFilter = (f: typeof stickyFilter) => {
    setStickyFilter(f);
    if (urlFilter) setParams({}, { replace: true });
  };
  const [creating, setCreating] = useState(false);
  const [checkInFor, setCheckInFor] = useState<ClientWithPackage | null>(null);
  const [dropInFor, setDropInFor] = useState<{ id: string; name: string } | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // The home screen's "New client" quick action lands on ?new=1. It's read
  // from the URL (not router state) because the tab slide remounts this
  // screen when it finishes, and opening waits for that slide to end.
  useEffect(() => {
    if (!createRequested) return;
    const timer = window.setTimeout(() => setCreating(true), 360);
    return () => window.clearTimeout(timer);
  }, [createRequested]);
  const closeCreate = () => {
    setCreating(false);
    if (createRequested) setParams({}, { replace: true });
  };

  // Each location keeps its own clients. (Clients from before locations show
  // at both, flagged, until they're given one.)
  const { locations: memberLocations, current: memberHere, ready: locsReady } = useCurrentLocation();
  const here = memberLocations.length > 1 ? (memberHere?.id ?? null) : null;
  const clients = (data?.clients ?? []).filter((c) => atLocation(c.homeLocationId, here));
  const shown = useMemo(() => clients.filter((c) => matchesClient(c, query) && (filter === "all" || (filter === "soon" ? endingSoon(c) !== null : planSummary(c, bundleTypes).tone === filter))), [clients, query, filter, bundleTypes]);
  const selected = clients.find((c) => c.id === selectedId) ?? null;
  // Desktop: the profile panel closes with Esc.
  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector("[role=dialog]") && setSelectedId(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  if (!locsReady || !data) return <Spinner />;

  const FILTERS = ["all", "active", "soon", "expired", "none"] as const;
  const FILTER_LABEL = { all: "All", active: "Active", soon: "Ending soon", expired: "Expired", none: "No plan" };
  const countOf = (f: (typeof FILTERS)[number]) => (f === "all" ? clients.length : f === "soon" ? clients.filter((c) => endingSoon(c) !== null).length : clients.filter((c) => planSummary(c, bundleTypes).tone === f).length);
  const empty =
    clients.length === 0 ? (
      <EmptyState bare icon="clients" title="No clients yet" body="Register your first client with + New client. You'll sell them a plan or PT package in the same step, and they get an app invite." action={{ label: t("+ New client"), onClick: () => setCreating(true) }} />
    ) : (
      <EmptyState bare icon="search" title="No one matches that search" body="Check the spelling, or search by phone number instead." action={{ label: t("+ New client"), onClick: () => setCreating(true) }} />
    );

  const sheets = (
    <>
      <CreateClientSheet open={creating} onClose={closeCreate} takenEmails={clients.map((c) => c.email ?? "")} planTypes={planTypes} series={series} bundleTypes={bundleTypes} coaches={coaches} />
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
      {/* A phone opens the client's sheet (it has View profile); a desktop shows the profile beside the table. */}
      <ClientSheet client={isMobile ? selected : null} onCheckIn={(c) => { setSelectedId(null); setCheckInFor(c); }} onClose={() => setSelectedId(null)} planTypes={planTypes} series={series} bundleTypes={bundleTypes} coaches={coaches} />
    </>
  );

  // Desktop: search, filters and the new-client button on one line, then a table.
  if (!isMobile) {
    return (
      <div className="bq-frontdesk-members-desktop" data-panel={selected ? "open" : undefined}>
        <div className="bq-frontdesk-members-main">
        <LocationSwitcher />
        <div className="bq-frontdesk-members-toolbar">
          <div className="bq-frontdesk-members-search">
            <SearchField value={query} onChange={setQuery} placeholder={t("Search by name or phone")} />
          </div>
          <ChipGroup>
            {FILTERS.map((f) => (
              <Chip key={f} size="sm" on={filter === f} onClick={() => setFilter(f)}>
                {t(FILTER_LABEL[f])} · {fmtNum(countOf(f))}
              </Chip>
            ))}
          </ChipGroup>
          <Button className="bq-frontdesk-members-new-client" size="md" onClick={() => setCreating(true)}>
            {t("+ New client")}
          </Button>
        </div>
        <Card className="bq-overflow-hidden" pad="none">
          {shown.length > 0 ? (
            <ClientTable clients={shown} bundleTypes={bundleTypes} coaches={coaches} showCoach={coaches.length > 0 && !isSoloOwner(profile?.role, orgMode)} compact={!!selected} locationScoped={!!here} selectedId={selectedId} onOpen={setSelectedId} onCheckIn={setCheckInFor} />
          ) : (
            empty
          )}
        </Card>
        </div>
        {selected && (
          <aside className="bq-frontdesk-members-panel" aria-label={t("Client profile")}>
            <Card pad="none" clip>
              <Suspense fallback={<Spinner />}>
                <ClientProfileView client={selected} variant="panel" onClose={() => setSelectedId(null)} onOpenFull={() => navigate(`/members/${selected.id}`)} />
              </Suspense>
            </Card>
          </aside>
        )}
        {sheets}
      </div>
    );
  }

  return (
    <div>
      <LocationSwitcher />
      <SearchField value={query} onChange={setQuery} placeholder={t("Search by name or phone")} />
      <div className="bq-frontdesk-members-filters"><ChipGroup>
        {FILTERS.map((f) => (
          <Chip key={f} size="sm" on={filter === f} onClick={() => setFilter(f)}>
            {t(FILTER_LABEL[f])} · {fmtNum(countOf(f))}
          </Chip>
        ))}
      </ChipGroup></div>

      <div className="bq-mt-4">
        <SectionHeader
          count={shown.length}
          right={
            <Button className="bq-frontdesk-members-new-client" size="md" onClick={() => setCreating(true)}>
              {t("+ New client")}
            </Button>
          }
        >
          {t({ all: "All clients", active: "Active", soon: "Ending soon", expired: "Expired", none: "No plan" }[filter])}
        </SectionHeader>
      </div>

      <div className="bq-frontdesk-members-cards">
        {shown.map((c) => {
          const plan = planSummary(c, bundleTypes);
          const soon = endingSoon(c);
          const ring = ringOf(c);
          return (
            <Card key={c.id} pad="none" className="bq-frontdesk-members-card">
              <button onClick={() => setSelectedId(c.id)} className="bq-plain bq-scale bq-frontdesk-members-card-hit">
                <PlanRing value={ring.value} text={ring.text === null ? "–" : fmtNum(ring.text)} tone={ring.tone} label={t(plan.detail)} />
                <div className="bq-grow">
                  <div className="bq-frontdesk-members-client-name">{c.name}</div>
                  <div className="bq-frontdesk-members-client-meta">
                    <bdi>{plan.title}</bdi> · {t(plan.detail)}
                    {soon && <span className="bq-frontdesk-members-ending-soon"> · {t(soon.label)}</span>}
                    {here && !c.homeLocationId && <span className="bq-frontdesk-members-no-location"> · {t("No location")}</span>}
                  </div>
                  <PlanPill client={c} />
                </div>
                <Icon className="bq-flip-rtl" name="chevron-right" size={16} />
              </button>
            </Card>
          );
        })}
        {shown.length === 0 && <Card pad="none">{empty}</Card>}
      </div>

      {sheets}
    </div>
  );
}
