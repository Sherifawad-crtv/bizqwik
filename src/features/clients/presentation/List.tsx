import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useLatch } from "../../../shared/hooks/useLatch";
import { useIsMobile } from "../../../design-system/hooks/useIsMobile";
import { useIsWide } from "../../../design-system/hooks/useIsWide";
import { EmptyState } from "../../../design-system/components/EmptyState";
import type { ClientWithPackage, Role } from "../../../shared/types";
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
  showAssignedCoach,
  canManage,
}: {
  clients: ClientWithPackage[];
  role: Role;
  myId: string;
  coachName: (id: string | null) => string | null;
  showAssignedCoach: boolean;
  canManage: boolean;
}) {
  const isMobile = useIsMobile();
  // A wide window shows the list on the left and the selected client beside it; narrower ones open a sheet.
  const split = useIsWide() && !isMobile;
  // ?filter=soon arrives from "Needs you" on the founder's Overview: running plans that end within 7 days.
  const [params] = useSearchParams();
  const [filters, setFilters] = useState<ClientFilters>(() => (params.get("filter") === "soon" ? ({ ...NO_FILTERS, status: "active", expiry: "7" } as ClientFilters) : NO_FILTERS));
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
      {!isMobile && <OverviewCards clients={clients} showGroupPlans={canManage} onPick={(patch) => setFilters({ ...patch, sort: filters.sort } as ClientFilters)} />}
      {canManage && !isMobile && (
        <div className="bq-clients-list-desk-note">
          New clients, plans and packages are handled at the front desk.
        </div>
      )}

      <div className={split ? "bq-clients-list-split" : undefined}>
        <div className="bq-clients-list-master">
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
        list={split}
        selectedId={split ? (selected?.id ?? null) : null}
        clients={shown}
        filtered={filtering}
        showAssignedCoach={showAssignedCoach}
        canManage={canManage}
        coachName={coachName}
        onSelect={setSelected}
        onEdit={setEditing}
        onDelete={setDeleting}
        onOpenActions={setActionsFor}
      />

        </div>
        {split && (
          <aside className="bq-clients-list-detail" aria-label="Client details">
            {shownSelected ? (
              <ClientDetailSheet key={shownSelected.id} embedded open client={shownSelected} role={role} myId={myId} coachName={coachName} onClose={() => setSelected(null)} />
            ) : (
              <EmptyState bare icon="clients" title="No client selected" body="Pick a client from the list to see their plan, package and coach." />
            )}
          </aside>
        )}
      </div>

      {shownSelected && !split && (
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
