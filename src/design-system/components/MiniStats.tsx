import type { ReactNode } from "react";

/** Three small facts side by side (visits this month, points, last visit): a number, a label and an optional small line under it.
 * Only show numbers the backend really returns; leave the tile out rather than guessing. */
export function MiniStats({ items }: { items: { value: ReactNode; label: string; sub?: ReactNode }[] }) {
  return (
    <div className="bq-mini-stats">
      {items.map((it) => (
        <div key={it.label} className="bq-mini-stats-tile">
          <b className="bq-mini-stats-value">{it.value}</b>
          <span className="bq-mini-stats-label">{it.label}</span>
          {it.sub != null && <small className="bq-mini-stats-sub">{it.sub}</small>}
        </div>
      ))}
    </div>
  );
}
