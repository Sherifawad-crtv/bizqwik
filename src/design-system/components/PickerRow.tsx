import type { ReactNode } from "react";
import { Icon } from "./Icon";

/** "Who's it for?" and every "choose one" line in a sheet: a white row with the avatar or icon tile, a small label over the
 * current value (a placeholder in grey until something is chosen), and "Change" with a chevron on the end. */
export function PickerRow({ lead, label, value, placeholder, changeLabel = "Change", onClick, testId }: { lead?: ReactNode; label: string; value?: string | null; placeholder?: string; changeLabel?: string; onClick: () => void; testId?: string }) {
  return (
    <button type="button" className="bq-picker-row" onClick={onClick} data-testid={testId}>
      {lead}
      <span className="bq-picker-row-text">
        <small className="bq-picker-row-label">{label}</small>
        <span className="bq-picker-row-value" data-empty={value ? undefined : ""}>
          {value || placeholder}
        </span>
      </span>
      <span className="bq-picker-row-change">
        {changeLabel}
        <Icon name="chevron-right" size={16} />
      </span>
    </button>
  );
}
