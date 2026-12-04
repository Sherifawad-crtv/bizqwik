import { IconButton } from "./IconButton";
import "./MonthSwitcher.css";

/** ‹ Month Year ›: steps through months one at a time. `prevLabel` / `nextLabel` name the arrows for screen readers.
 * The arrows point the way time reads in the app's direction (they flip in Arabic). */
export function MonthSwitcher({ label, onPrev, onNext, prevLabel, nextLabel, canNext = true, canPrev = true }: {
  label: string;
  onPrev: () => void;
  onNext: () => void;
  prevLabel: string;
  nextLabel: string;
  canNext?: boolean;
  canPrev?: boolean;
}) {
  return (
    <div className="bq-month-switcher" data-testid="month-switcher">
      <IconButton icon="chevron-left" label={prevLabel} tone="neutral" size={18} className="bq-month-switcher-arrow" onClick={onPrev} disabled={!canPrev} />
      <span className="bq-month-switcher-label" aria-live="polite">{label}</span>
      <IconButton icon="chevron-right" label={nextLabel} tone="neutral" size={18} className="bq-month-switcher-arrow" onClick={onNext} disabled={!canNext} />
    </div>
  );
}
