import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useLatch } from "../../../shared/hooks/useLatch";
import { useIsMobile } from "../../../design-system/hooks/useIsMobile";
import type { BundleType, ClientWithPackage, Role } from "../../../shared/types";
import { ConfirmSheet } from "../../../design-system/components/ConfirmSheet";
import { NO_FILTERS, filterClients, isFiltering, type ClientFilters } from "../domain/clientFilters";
import { coachChoices as coachesIn } from "../domain/roster";
import { deleteClient } from "./hooks/useClientActions";
import { OverviewCards } from "./Overview";
import { ClientFilterBar } from "./Filters";
import { ClientRoster } from "./Roster";
import { ClientActionSheet, ClientDetailSheet, ClientEditSheet } from "./Sheets";
import "./List.css";

export function ClientList({
  clients,
  role,
  myId,
  coachName,
  bundleTypes,
  showAssignedCoach,
  canManage,
}: {
  bundleTypes?: BundleType[];
  clients: ClientWithPackage[];
  role: Role;
  myId: string;
  coachName: (id: string | null) => string | null;
  showAssignedCoach: boolean;
  canManage: boolean;
}) {
  const isMobile = useIsMobile();
  // ?filter=soon arrives from "Needs you" on the founder's Overview: running plans that end within 7 days.
  const [params] = useSearchParams();
  const [filters, setFilters] = useState<ClientFilters>(() => {
    const start = showAssignedCoach ? NO_FILTERS : ({ ...NO_FILTERS, sort: "attention" } as ClientFilters); // a coach starts with who needs attention
    return params.get("filter") === "soon" ? ({ ...start, status: "active", expiry: "7" } as ClientFilters) : start;
  });
  const [selected, setSelected] = useState<ClientWithPackage | null>(null);
  const [editing, setEditing] = useState<ClientWithPackage | null>(null);
  const [deleting, setDeleting] = useState<ClientWithPackage | null>(null);
  const [actionsFor, setActionsFor] = useState<ClientWithPackage | null>(null);
  const shownSelected = useLatch(selected);
  const shownEditing = useLatch(editing);
  const shownDeleting = useLatch(deleting);
  const shownActionsFor = useLatch(actionsFor);

  const shown = filterClients(clients, filters);
  const filtering = isFiltering(filters);
  const coachChoices = showAssignedCoach ? coachesIn(clients, coachName) : null;

  return (
    <div>
      {clients.length > 0 && <ClientFilterBar clients={clients} filters={filters} onChange={setFilters} coaches={coachChoices} />}
      {clients.length > 0 && <OverviewCards strip={isMobile} clients={clients} showGroupPlans={canManage && !isMobile} onPick={(patch) => setFilters({ ...patch, sort: filters.sort } as ClientFilters)} />}
      {canManage && !isMobile && (
        <div className="bq-clients-list-desk-note">
          New clients, plans and packages are handled at the front desk.
        </div>
      )}

      <div className="bq-clients-list-roster-header">
        <span className="bq-h2">Roster</span>
        <span data-testid="roster-count" className="bq-note">
          {filtering ? `${shown.length} of ${clients.length} clients` : `${clients.length} clients`}
        </span>
        {filtering && (
          <button className="bq-clients-list-clear-filters"
            onClick={() => setFilters({ ...NO_FILTERS, sort: filters.sort })}
          >
            Clear filters
          </button>
        )}
      </div>

      <ClientRoster
        clients={shown}
        filtered={filtering}
        showAssignedCoach={showAssignedCoach}
        canManage={canManage}
        coachName={coachName}
        bundleTypes={bundleTypes}
        onSelect={setSelected}
        onEdit={setEditing}
        onDelete={setDeleting}
        onOpenActions={setActionsFor}
      />

      {shownSelected && (
        <ClientDetailSheet
          open={!!selected}
          client={shownSelected}
          role={role}
          myId={myId}
          coachName={coachName}
          onClose={() => setSelected(null)}
        />
      )}

      {canManage && shownActionsFor && (
        <ClientActionSheet
          open={!!actionsFor}
          client={shownActionsFor}
          onClose={() => setActionsFor(null)}
          onEdit={() => {
            // Let the action sheet's own close animation finish before the
            // edit sheet opens — both are portaled full-screen overlays, so
            // opening the next one immediately would flash two backdrops.
            setActionsFor(null);
            window.setTimeout(() => setEditing(shownActionsFor), 260);
          }}
          onDelete={() => {
            setActionsFor(null);
            window.setTimeout(() => setDeleting(shownActionsFor), 260);
          }}
        />
      )}

      {canManage && shownEditing && <ClientEditSheet open={!!editing} client={shownEditing} onClose={() => setEditing(null)} />}

      {canManage && shownDeleting && (
        <ConfirmSheet
          open={!!deleting}
          onClose={() => setDeleting(null)}
          kicker="DELETE CLIENT"
          title={`Delete ${shownDeleting.name}?`}
          sub="This also removes their package and delivery history. This can't be undone."
          confirmLabel="Delete client"
          danger
          onConfirm={async () => {
            await deleteClient(shownDeleting.id);
          }}
        />
      )}
    </div>
  );
}
