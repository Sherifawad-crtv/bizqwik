import { CapacityBar } from "../../../../design-system/components/CapacityBar";
import { Button } from "../../../../design-system/components/Button";
import { cx } from "../../../../design-system/cx";
import { PlanPill } from "../../../../shared/components/PlanPill";
import { endingSoon, planSummary } from "../../../../shared/domain/deskStatus";
import type { BundleType, ClientWithPackage } from "../../../../shared/types";
import type { CoachOption } from "../../domain/types";
import "./ClientTable.css";

/** The desktop clients list: one row per client, one column per thing the desk
 * looks up (who, phone, plan, status, when it ends, coach). Opening a row shows
 * the client beside the table. */
export function ClientTable({
  clients,
  bundleTypes,
  coaches,
  showCoach: coachColumn,
  compact,
  locationScoped,
  selectedId,
  onOpen,
  onCheckIn,
}: {
  clients: ClientWithPackage[];
  bundleTypes: BundleType[];
  coaches: CoachOption[];
  /** A team gym with coaches shows who each client's coach is. */
  showCoach: boolean;
  /** A profile is open beside the table: only who, plan, status and when it ends. */
  compact?: boolean;
  /** The gym has several locations, so a client with none is flagged. */
  locationScoped: boolean;
  selectedId: string | null;
  onOpen: (id: string) => void;
  /** Checks the client in without opening them (shown when the row is hovered or focused). */
  onCheckIn: (c: ClientWithPackage) => void;
}) {
  const showCoach = coachColumn && !compact;
  return (
    <table className="bq-frontdesk-client-table" data-compact={compact || undefined}>
      <thead>
        <tr>
          {["Client", ...(compact ? [] : ["Phone"]), "Plan", "Status", "Ends / left", ...(showCoach ? ["Coach"] : []), ...(compact ? [] : [""])].map((h) => (
            <th key={h || "action"} scope="col" className={cx("bq-label", "bq-frontdesk-client-table-head", h === "Coach" && "bq-frontdesk-client-table-coach")}>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {clients.map((c) => {
          const plan = planSummary(c, bundleTypes);
          const soon = endingSoon(c);
          return (
            <tr key={c.id} className="bq-frontdesk-client-table-row" data-selected={c.id === selectedId || undefined} onClick={() => onOpen(c.id)}>
              <td className="bq-frontdesk-client-table-cell bq-frontdesk-client-table-who">
                <button type="button" className="bq-plain bq-frontdesk-client-table-name">
                  {c.name}
                </button>
                {locationScoped && !c.homeLocationId && <span className="bq-frontdesk-client-table-no-location">No location</span>}
              </td>
              {!compact && <td className="bq-frontdesk-client-table-cell bq-frontdesk-client-table-phone">{c.phone || "—"}</td>}
              <td className="bq-frontdesk-client-table-cell">{plan.title}</td>
              <td className="bq-frontdesk-client-table-cell">
                <PlanPill client={c} />
              </td>
              <td className="bq-frontdesk-client-table-cell bq-frontdesk-client-table-detail">
                {plan.detail}
                {soon && <span className="bq-frontdesk-client-table-soon"> · {soon.label}</span>}
                {plan.left !== undefined && <CapacityBar className="bq-frontdesk-client-table-bar" value={plan.left} tone={soon ? "warning" : "primary"} label="Plan left" />}
              </td>
              {showCoach && <td className={cx("bq-frontdesk-client-table-cell", "bq-frontdesk-client-table-coach")}>{coaches.find((k) => k.id === c.assignedCoachId)?.name ?? "—"}</td>}
              {!compact && (
              <td className="bq-frontdesk-client-table-cell bq-frontdesk-client-table-action">
                <Button variant="secondary" size="md" aria-label={`Check in ${c.name}`} onClick={(e) => { e.stopPropagation(); onCheckIn(c); }}>
                  Check in
                </Button>
              </td>
              )}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
