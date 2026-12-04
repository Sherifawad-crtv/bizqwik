import "./BarList.css";

export interface BarListItem {
  key: string;
  label: string;
  /** The figure shown at the end of the row ("12,000 EGP"). */
  valueLabel: string;
  /** How full the bar is, 0 to 1. */
  share: number;
  /** A small note beside the figure ("38%"). */
  note?: string;
}

/** Horizontal bars, one row each: the label, its figure, and a 14px bar showing its share. For "where the
 * money came from" style breakdowns. */
export function BarList({ items }: { items: BarListItem[] }) {
  return (
    <ul className="bq-bar-list">
      {items.map((it) => (
        <li key={it.key} className="bq-bar-list-row">
          <div className="bq-bar-list-head">
            <span className="bq-bar-list-label">{it.label}</span>
            <span className="bq-bar-list-value tabular">{it.valueLabel}</span>
            {it.note && <span className="bq-bar-list-note tabular">{it.note}</span>}
          </div>
          <div className="bq-bar-list-track" role="presentation">
            <div className="bq-bar-list-fill" style={{ width: `${Math.max(0, Math.min(1, it.share)) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
