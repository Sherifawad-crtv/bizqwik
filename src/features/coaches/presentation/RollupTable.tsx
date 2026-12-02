import { cx } from "../../../design-system/cx";
import { Avatar } from "../../../design-system/components/Avatar";
import { StatePill } from "../../../shared/components/StatePill";
import { Icon } from "../../../design-system/components/Icon";
import { RowMenu, type RowMenuItem } from "../../../design-system/components/RowMenu";
import { EmptyState } from "../../../design-system/components/EmptyState";
import type { ComponentProps } from "react";

type EmptyProps = Partial<ComponentProps<typeof EmptyState>>;
import { useIsMobile } from "../../../design-system/hooks/useIsMobile";
import type { State } from "../../../shared/types";
import { egp } from "../../../shared/format";
import "./RollupTable.css";

export interface ListRow {
  id: string;
  name: string;
  avatarUrl?: string | null;
  title: string;
  meta: string;
  sub?: string;
  state?: State;
  amount: number;
  onClick?: () => void;
  /** The ⋯ menu at the end of the row (e.g. Record payment). Tapping the row still opens it. */
  actions?: { label: string; items: RowMenuItem[] };
}

function DesktopRow({ r }: { r: ListRow }) {
  return (
    <div
      onClick={r.onClick}
      className={cx(r.onClick ? "bq-row" : undefined, "bq-coaches-rollup-table-desktop-row")}
    >
      <div className="bq-flex bq-items-center bq-gap-3 bq-min-w-0">
        <Avatar name={r.name} size={32} src={r.avatarUrl} />
        <div className="bq-min-w-0">
          <div className="bq-coaches-rollup-table-desktop-title">{r.title}</div>
          {r.sub && <div className="bq-note">{r.sub}</div>}
        </div>
      </div>
      <div className="bq-coaches-rollup-table-desktop-meta">{r.meta}</div>
      <div>{r.state && <StatePill state={r.state} />}</div>
      <div className="tabular bq-stat-sm bq-text-right">{egp(r.amount)}</div>
      <div className="bq-flex bq-justify-end bq-fg-tertiary">
        {r.actions ? <RowMenu label={r.actions.label} items={r.actions.items} /> : r.onClick && <Icon name="chevron-right" size={16} />}
      </div>
    </div>
  );
}

export function RollupTable({
  colA,
  colB,
  rows,
  empty,
}: {
  colA: string;
  colB: string;
  rows: ListRow[];
  /** Why the list is empty and what to do about it. */
  empty?: EmptyProps;
}) {
  const isMobile = useIsMobile();

  if (rows.length === 0) {
    return <EmptyState icon="coaches" title="Nothing here yet" {...empty} />;
  }

  if (isMobile) {
    return (
      <div className="bq-stack">
        {rows.map((r) => (
          <div key={r.id} onClick={r.onClick} className="bq-card bq-card--sm bq-flex bq-gap-4 bq-items-center bq-coaches-rollup-table-row" data-clickable={r.onClick ? "" : undefined}>
            <Avatar name={r.name} size={38} src={r.avatarUrl} />
            <div className="bq-grow">
              <div className="bq-coaches-rollup-table-row-line">
                <span className="bq-coaches-rollup-table-row-title">{r.title}</span>
                <span className="tabular bq-stat-sm bq-nowrap">{egp(r.amount)}</span>
              </div>
              <div className="bq-coaches-rollup-table-row-line">
                <span className="bq-coaches-rollup-table-row-meta">{r.meta}</span>
                {/* The month's state and its pay status are one badge, not two. */}
                {r.state && <StatePill state={r.state} label={r.sub} />}
              </div>
            </div>
            {r.actions ? (
              <RowMenu label={r.actions.label} items={r.actions.items} />
            ) : (
              r.onClick && (
                <span className="bq-flex-none bq-fg-tertiary bq-flex">
                  <Icon name="chevron-right" size={16} />
                </span>
              )
            )}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="bq-panel">
      <div className="bq-coaches-rollup-table-column-headers">
        <span>{colA}</span>
        <span>{colB}</span>
        <span>STATUS</span>
        <span className="bq-text-right">AMOUNT</span>
        <span />
      </div>
      {rows.map((r) => (
        <DesktopRow key={r.id} r={r} />
      ))}
    </div>
  );
}
