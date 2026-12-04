import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Avatar } from "../../../design-system/components/Avatar";
import { Button } from "../../../design-system/components/Button";
import { Card } from "../../../design-system/components/Card";
import { Chip } from "../../../design-system/components/Chip";
import { ConfirmSheet } from "../../../design-system/components/ConfirmSheet";
import { EmptyState } from "../../../design-system/components/EmptyState";
import { Icon, type IconName } from "../../../design-system/components/Icon";
import { SearchField } from "../../../design-system/components/SearchField";
import { Sheet } from "../../../design-system/components/Sheet";
import { StatusBadge } from "../../../design-system/components/Tag";
import { useIsMobile } from "../../../design-system/hooks/useIsMobile";
import { useLatch } from "../../../shared/hooks/useLatch";
import { useNow } from "../../../shared/hooks/useNow";
import { dateLabel, fmt } from "../../../shared/format";
import { useT } from "../../../shared/i18n/i18n";
import { Name } from "../../../shared/i18n/Name";
import type { ClientWithPackage } from "../../../shared/types";
import { CHIPS, chipCounts, founderRows, isChip, type ClientChip, type FounderRow } from "../domain/founderClients";
import { deleteClient } from "./hooks/useClientActions";
import { ClientEditSheet } from "./Sheets";
import "./FounderClients.css";

interface Props {
  clients: ClientWithPackage[];
  coachName: (id: string | null) => string | null;
}

/** The founder's roster: search, chips, and one row per client with the plan, its end date, the coach,
 * what they paid and one status. Those who need renewing or are ending come first. A tap opens the
 * profile; the dots open view / edit / delete. */
export function FounderClients({ clients, coachName }: Props) {
  const { t, egp } = useT();
  const navigate = useNavigate();
  const desktop = !useIsMobile();
  const now = useNow();
  const [params] = useSearchParams();
  const [q, setQ] = useState("");
  const [chip, setChip] = useState<ClientChip>(() => {
    const f = params.get("filter");
    return f === "soon" ? "soon" : isChip(f) ? f : "all";
  });
  const [menuFor, setMenuFor] = useState<ClientWithPackage | null>(null);
  const [editing, setEditing] = useState<ClientWithPackage | null>(null);
  const [deleting, setDeleting] = useState<ClientWithPackage | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const menuShown = useLatch(menuFor);
  const editShown = useLatch(editing);
  const deleteShown = useLatch(deleting);

  const rows = founderRows(clients, q, chip, now);
  const counts = chipCounts(clients, now);
  const attention = counts.soon + counts.low + counts.renew;
  const selected = desktop ? (rows.find((r) => r.client.id === picked) ?? rows[0] ?? null) : null;

  const statusText = (r: FounderRow) => t(r.status.key, "count" in r.status ? { count: r.status.count } : undefined);
  const planLine = (r: FounderRow) => {
    const f = r.facts;
    if (f.state === "none" || !f.endsOn) return t("clients.row.noPlan");
    const plan = f.planNames.join(" + ");
    return `${plan} · ${t(f.state === "ended" ? "clients.row.ended" : "clients.row.ends", { date: dateLabel(f.endsOn) })}`;
  };
  const coachLine = (c: ClientWithPackage) => coachName(c.assignedCoachId) ?? t("clients.row.noCoach");
  const open = (c: ClientWithPackage) => navigate(`/clients/${c.id}`);

  const list =
    rows.length === 0 ? (
      <EmptyState icon="clients" title={clients.length === 0 ? t("clients.empty.title") : t("clients.noMatch.title")} body={clients.length === 0 ? t("clients.empty.body") : t("clients.noMatch.body")} />
    ) : (
      <Card pad="none" clip data-testid="client-list">
        {desktop && (
          <div className="bq-clients-founder-head" aria-hidden>
            <span>{t("clients.col.client")}</span><span>{t("clients.col.coach")}</span><span>{t("clients.col.status")}</span><span>{t("clients.col.value")}</span><span />
          </div>
        )}
        {rows.map((r) => (
          <div key={r.client.id} className="bq-clients-founder-row" data-selected={selected?.client.id === r.client.id ? "" : undefined} data-testid="client-row">
            <button type="button" className="bq-plain bq-clients-founder-main" onClick={() => (desktop ? setPicked(r.client.id) : open(r.client))}>
              <span className="bq-clients-founder-avatar"><Avatar name={r.client.name} size={40} /></span>
              <span className="bq-clients-founder-who">
                <b className="bq-clients-founder-name"><Name>{r.client.name}</Name></b>
                <span className="bq-clients-founder-sub">{planLine(r)}{!desktop && ` · ${coachLine(r.client)}`}</span>
              </span>
              {desktop && <span className="bq-clients-founder-coach">{coachLine(r.client)}</span>}
              <span className="bq-clients-founder-status"><StatusBadge tone={r.status.tone}>{statusText(r)}</StatusBadge></span>
              {(desktop || r.value !== null) && <span className="bq-clients-founder-value tabular">{r.value === null ? "—" : egp(r.value)}</span>}
            </button>
            <button type="button" className="bq-plain bq-clients-founder-more" aria-label={t("clients.actions.for", { name: r.client.name })} onClick={() => setMenuFor(r.client)}>
              <Icon name="menu" size={20} />
            </button>
          </div>
        ))}
      </Card>
    );

  return (
    <div className="bq-clients-founder">
      <h1 className="bq-text-large-title bq-clients-founder-title">{t("clients.title")}</h1>

      <div className="bq-clients-founder-layout">
        <div className="bq-clients-founder-main-col">
          <SearchField value={q} onChange={setQ} placeholder={t("clients.search")} />
          <div className="bq-clients-founder-chips" role="group">
            {CHIPS.map((c) => (
              <Chip key={c} on={chip === c} onClick={() => setChip(c)} testId={`chip-${c}`}>
                {t(`clients.chip.${c}`)} <span className="tabular">{fmt(counts[c])}</span>
              </Chip>
            ))}
          </div>

          <Card className="bq-clients-founder-summary" data-testid="clients-summary">
            <div><span className="bq-label">{t("clients.summary.clients")}</span><b className="tabular">{fmt(clients.length)}</b></div>
            <div><span className="bq-label">{t("clients.summary.active")}</span><b className="tabular">{fmt(counts.active)}</b></div>
            <div><span className="bq-label">{t("clients.summary.attention")}</span><b className="tabular">{fmt(attention)}</b></div>
          </Card>
          <p className="bq-note bq-clients-founder-hint">{t("clients.cstatus.hint")}</p>

          {list}
          <p className="bq-note">{t("clients.note.desk")}</p>
        </div>

        {desktop && (
          <aside className="bq-clients-founder-aside">
            <Card>
              {selected ? (
                <div className="bq-clients-founder-panel" data-testid="client-panel">
                  <div className="bq-clients-founder-panel-who">
                    <Avatar name={selected.client.name} size={48} />
                    <div className="bq-grow bq-min-w-0">
                      <div className="bq-text-title-2"><Name>{selected.client.name}</Name></div>
                      <div className="bq-note">{planLine(selected)}</div>
                    </div>
                  </div>
                  <StatusBadge tone={selected.status.tone}>{statusText(selected)}</StatusBadge>
                  <div className="bq-note">{coachLine(selected.client)}</div>
                  <Button fullWidth size="lg" onClick={() => open(selected.client)}>{t("clients.actions.view")}</Button>
                  <Button fullWidth variant="secondary" onClick={() => setEditing(selected.client)}>{t("clients.actions.edit")}</Button>
                  <Button fullWidth variant="danger" onClick={() => setDeleting(selected.client)}>{t("clients.actions.delete")}</Button>
                </div>
              ) : (
                <div className="bq-note">{t("clients.panel.empty")}</div>
              )}
            </Card>
          </aside>
        )}
      </div>

      {menuShown && (
        <Sheet open={!!menuFor} onClose={() => setMenuFor(null)}>
          <div className="bq-clients-founder-panel-who">
            <Avatar name={menuShown.name} size={44} />
            <div className="bq-text-title-2"><Name>{menuShown.name}</Name></div>
          </div>
          <div className="bq-clients-founder-actions">
            {([
              ["account", "clients.actions.view", () => open(menuShown)],
              ["pencil", "clients.actions.edit", () => { setMenuFor(null); window.setTimeout(() => setEditing(menuShown), 260); }],
              ["trash", "clients.actions.delete", () => { setMenuFor(null); window.setTimeout(() => setDeleting(menuShown), 260); }],
            ] as [IconName, "clients.actions.view" | "clients.actions.edit" | "clients.actions.delete", () => void][]).map(([icon, key, run]) => (
              <button key={key} type="button" className="bq-plain bq-scale bq-clients-founder-action" data-danger={icon === "trash" ? "" : undefined} onClick={run}>
                <Icon name={icon} size={20} />
                <span className="bq-grow">{t(key)}</span>
              </button>
            ))}
          </div>
        </Sheet>
      )}
      {editShown && <ClientEditSheet open={!!editing} client={editShown} onClose={() => setEditing(null)} />}
      {deleteShown && (
        <ConfirmSheet
          open={!!deleting}
          onClose={() => setDeleting(null)}
          kicker={t("clients.delete.kicker")}
          title={t("clients.delete.title", { name: deleteShown.name })}
          sub={t("clients.delete.sub")}
          confirmLabel={t("clients.delete.confirm")}
          cancelLabel={t("common.cancel")}
          danger
          onConfirm={async () => {
            await deleteClient(deleteShown.id);
          }}
        />
      )}
    </div>
  );
}
