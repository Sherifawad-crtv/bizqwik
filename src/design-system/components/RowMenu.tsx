import { useState } from "react";
import { cx } from "../cx";
import { Icon, type IconName } from "./Icon";
import { IconButton } from "./IconButton";
import { Sheet } from "./Sheet";
import "./RowMenu.css";

export interface RowMenuItem {
  label: string;
  onClick: () => void;
  icon?: IconName;
  /** Destructive: shown last, in red. Pair it with a ConfirmSheet. */
  danger?: boolean;
}

/** The "⋯" at the end of a list row: one place for everything you can do to the row
 * (Edit, Duplicate, Delete…). Destructive items go last and are red. Tapping the row
 * itself opens it; this never does, so a stray tap can't delete anything. */
export function RowMenu({ label, items, className }: { label: string; items: RowMenuItem[]; className?: string }) {
  const [open, setOpen] = useState(false);
  const ordered = [...items.filter((i) => !i.danger), ...items.filter((i) => i.danger)];
  return (
    // Clicks inside (and in the sheet, which React bubbles through here) never reach the row.
    <span className={cx("bq-row-menu", className)} onClick={(e) => e.stopPropagation()}>
      <IconButton icon="menu" label={label} tone="neutral" onClick={() => setOpen(true)} />
      <Sheet open={open} onClose={() => setOpen(false)} width={360}>
        <div className="bq-label">{label.toUpperCase()}</div>
        <div className="bq-row-menu-list">
          {ordered.map((i) => (
            <button
              key={i.label}
              type="button"
              className="bq-plain bq-row-menu-item"
              data-danger={i.danger || undefined}
              onClick={() => {
                setOpen(false);
                i.onClick();
              }}
            >
              {i.icon && <Icon name={i.icon} size={18} />}
              <span>{i.label}</span>
            </button>
          ))}
        </div>
      </Sheet>
    </span>
  );
}
