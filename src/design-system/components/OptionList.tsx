import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";
import { IconTile } from "./IconTile";

/** A small label ("Other ways in") over a group of OptionRows: white, radius 20, rows 60 tall with dividers. */
export function OptionList({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <div className="bq-option-list">
      {label && <div className="bq-option-list-label">{label}</div>}
      <div className="bq-option-list-group" role="group" aria-label={label}>
        {children}
      </div>
    </div>
  );
}

/** One row of an OptionList. Without `selected` it is a way in: icon tile, title, detail, chevron.
 * With `selected` (true or false) it is a choice: a radio ring at the start (the chosen one gets a thick violet ring) and the price at the end. */
export function OptionRow({ icon, title, detail, price, selected, onClick, disabled, testId }: { icon?: IconName; title: string; detail?: ReactNode; price?: ReactNode; selected?: boolean; onClick: () => void; disabled?: boolean; testId?: string }) {
  const choice = selected !== undefined;
  return (
    <button type="button" className="bq-option-row" onClick={onClick} disabled={disabled} data-testid={testId} role={choice ? "radio" : undefined} aria-checked={choice ? selected : undefined}>
      {choice ? <span className="bq-option-row-radio" data-on={selected ? "" : undefined} aria-hidden /> : icon ? <IconTile icon={icon} /> : null}
      <span className="bq-option-row-text">
        <span className="bq-option-row-title">{title}</span>
        {detail && <span className="bq-option-row-detail">{detail}</span>}
      </span>
      {price != null && <span className="bq-option-row-price">{price}</span>}
      {!choice && (
        <span className="bq-option-row-chevron" aria-hidden>
          <Icon name="chevron-right" size={16} />
        </span>
      )}
    </button>
  );
}
