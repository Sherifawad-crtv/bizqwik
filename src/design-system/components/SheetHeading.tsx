import type { ReactNode } from "react";
import { Icon } from "./Icon";

interface SheetHeadingProps {
  title: string;
  /** A small mono eyebrow over the title (FRONT DESK). Only the section-label role uses mono. */
  kicker?: string;
  /** A second line under the title (13.5, secondary). */
  sub?: ReactNode;
  /** A status badge under the title, in place of a sub line. */
  badge?: ReactNode;
  /** The 48 px avatar or icon tile at the start. Ignored when `onBack` is given. */
  lead?: ReactNode;
  /** Shows the round back arrow at the start (a step inside the sheet). */
  onBack?: () => void;
  backLabel?: string;
  /** Shows the round ✕ at the end. Every sheet that isn't mid-flow has one; there are no Cancel buttons. */
  onClose?: () => void;
  closeLabel?: string;
}

/** The top of a sheet: [avatar or back arrow] title with a sub line or badge, and the ✕ at the end.
 * Close with ✕, swipe or tap outside; never add a Cancel button under the actions. */
export function SheetHeading({ kicker, title, sub, badge, lead, onBack, backLabel = "Back", onClose, closeLabel = "Close" }: SheetHeadingProps) {
  return (
    <div className="bq-sheet-heading">
      {onBack ? (
        <button type="button" className="bq-sheet-heading-round bq-sheet-heading-back bq-hit" aria-label={backLabel} onClick={onBack}>
          <Icon name="chevron-left" size={18} />
        </button>
      ) : (
        lead
      )}
      <div className="bq-sheet-heading-text">
        {kicker && <div className="bq-section-label bq-sheet-heading-kicker">{kicker}</div>}
        <div className="bq-sheet-heading-title bq-rise">{title}</div>
        {badge ?? (sub ? <div className="bq-sheet-heading-sub">{sub}</div> : null)}
      </div>
      {onClose && (
        <button type="button" className="bq-sheet-heading-round bq-sheet-heading-close bq-hit" aria-label={closeLabel} onClick={onClose}>
          <Icon name="close" size={16} />
        </button>
      )}
    </div>
  );
}
