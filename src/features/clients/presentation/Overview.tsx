import type { ClientWithPackage } from "../../../shared/types";
import { NO_FILTERS, type ClientFilters } from "../domain/clientFilters";
import { rosterCounts } from "../domain/roster";
import { useNow } from "../../../shared/hooks/useNow";
import "./Overview.css";

/** The roster in numbers, each a shortcut to its filter. `strip`: one scrolling row (a phone) instead of a grid. */
export function OverviewCards({ clients, showGroupPlans, onPick, strip = false }: { clients: ClientWithPackage[]; showGroupPlans: boolean; onPick: (patch: Partial<ClientFilters>) => void; strip?: boolean }) {
  const now = useNow();
  const n = rosterCounts(clients, now);
  const stats: { k: string; v: number; patch: Partial<ClientFilters> }[] = [
    { k: "TOTAL CLIENTS", v: n.total, patch: {} },
    ...(showGroupPlans ? [{ k: "ON A GROUP PLAN", v: n.onGroupPlan, patch: {} }] : []),
    { k: "ACTIVE", v: n.active, patch: { status: "active" } },
    { k: "NEEDS RENEWAL", v: n.needsRenewal, patch: { status: "ended" } },
    { k: "EXPIRING SOON", v: n.expiringSoon, patch: { status: "active", expiry: "7" } },
  ];
  return (
    <div className="bq-clients-overview-stats" data-strip={strip || undefined}>
      {stats.map((s) => (
        <button
          key={s.k}
          onClick={() => onPick({ ...NO_FILTERS, ...s.patch })}
          className="bq-card bq-clients-overview-stat"
        >
          <div className="bq-label">{s.k}</div>
          <div className="tabular bq-clients-overview-stat-value">{s.v}</div>
        </button>
      ))}
    </div>
  );
}
