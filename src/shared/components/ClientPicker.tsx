import { cx } from "../../design-system/cx";
import { useMemo, useState } from "react";
import { Avatar } from "../../design-system/components/Avatar";
import { Card } from "../../design-system/components/Card";
import { EmptyState } from "../../design-system/components/EmptyState";
import { Icon, type IconName } from "../../design-system/components/Icon";
import { listRowClass } from "../../design-system/components/ListRow";
import { SearchField } from "../../design-system/components/SearchField";
import { matchesClient } from "../domain/deskStatus";
import type { ClientWithPackage } from "../types";
import { PlanPill } from "./PlanPill";
import "./ClientPicker.css";

/** The one way to choose a client at the desk: a search field, then "Add new
 * client" and "Walk-in" (only where the job allows them), then the clients
 * (avatar, name, phone, status). Check-in, drop-in, guest invitations and
 * renewals all use it, so they look and work the same. */
export function ClientPicker({
  clients,
  onPick,
  filter,
  emptyTitle,
  emptyBody,
  onCreate,
  onWalkIn,
  listWhenEmpty = true,
}: {
  clients: ClientWithPackage[];
  onPick: (c: ClientWithPackage) => void;
  filter?: (c: ClientWithPackage) => boolean;
  /** When clients exist but none pass `filter` (e.g. nobody has guest passes). */
  emptyTitle?: string;
  emptyBody?: string;
  /** Shows "Add new client" first: opens the new-client flow. */
  onCreate?: () => void;
  /** Shows "Walk-in" next: someone without a client record yet. */
  onWalkIn?: () => void;
  /** False: the clients appear only once something is typed (a page that has something better to show first). */
  listWhenEmpty?: boolean;
}) {
  const [query, setQuery] = useState("");
  const eligible = filter ? clients.filter(filter).length : clients.length;
  const listed = listWhenEmpty || query.trim() !== "" || clients.length === 0;
  const shown = useMemo(() => (listed ? clients.filter((c) => (!filter || filter(c)) && matchesClient(c, query)).slice(0, 30) : []), [clients, filter, query, listed]);
  const pinned: { label: string; icon: IconName; onClick: () => void }[] = [
    ...(onCreate ? [{ label: "Add new client", icon: "user-plus" as IconName, onClick: onCreate }] : []),
    ...(onWalkIn ? [{ label: "Walk-in", icon: "ticket" as IconName, onClick: onWalkIn }] : []),
  ];
  return (
    <div>
      <SearchField value={query} onChange={setQuery} />
      <Card className="bq-mt-2 bq-overflow-hidden" pad="none">
        {pinned.map((p, i) => (
          <button key={p.label} type="button" className={cx("bq-plain", listRowClass(i < pinned.length - 1 || shown.length > 0, "compact", "bq-client-picker-row"))} onClick={p.onClick}>
            <span className="bq-client-picker-pinned-icon">
              <Icon name={p.icon} size={20} />
            </span>
            <span className="bq-client-picker-pinned-label">{p.label}</span>
          </button>
        ))}
        {shown.map((c, i) => (
          <button key={c.id} type="button" className={cx("bq-plain", listRowClass(i < shown.length - 1, "compact", "bq-client-picker-row"))} onClick={() => onPick(c)}>
            <Avatar name={c.name} size={40} />
            <span className="bq-grow">
              <span className="bq-client-picker-name">{c.name}</span>
              <span className="bq-client-picker-phone">{c.phone || "No phone"}</span>
            </span>
            <PlanPill client={c} />
          </button>
        ))}
        {listed && shown.length === 0 &&
          (clients.length === 0 ? (
            <EmptyState bare icon="clients" title="No clients yet" body="Register your first client — then they can be found here." action={onCreate ? { label: "+ New client", onClick: onCreate } : undefined} />
          ) : eligible === 0 ? (
            <EmptyState bare icon="clients" title={emptyTitle ?? "No one to show"} body={emptyBody} />
          ) : (
            <EmptyState bare icon="search" title={`No one matches “${query.trim()}”`} body="Check the spelling, or search by phone number instead." />
          ))}
      </Card>
    </div>
  );
}
