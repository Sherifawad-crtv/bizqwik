import type { ReactNode } from "react";
import { Icon } from "./Icon";

/** A selectable filter or choice (on / off). `count` is the small number after the label (All 24). size sm for dense rows. */
export function Chip({ on, onClick, children, count, size, testId }: { on: boolean; onClick: () => void; children: ReactNode; count?: number | string; size?: "sm"; testId?: string }) {
  return (
    <button type="button" data-testid={testId} aria-pressed={on} className={size === "sm" ? "bq-chip bq-chip--sm bq-still" : "bq-chip bq-still"} onClick={onClick}>
      {children}
      {count != null && <span className="bq-chip-count">{count}</span>}
    </button>
  );
}

/** A chip that is a filter already applied (Ending soon ✕): dark, and the ✕ takes it away. */
export function RemovableChip({ children, onRemove, removeLabel = "Remove filter", testId }: { children: ReactNode; onRemove: () => void; removeLabel?: string; testId?: string }) {
  return (
    <button type="button" data-testid={testId} aria-label={`${removeLabel}: ${typeof children === "string" ? children : ""}`.trim()} className="bq-chip bq-chip--removable bq-still" onClick={onRemove}>
      {children}
      <Icon name="close" size={14} aria-hidden />
    </button>
  );
}

/** Chips in a row. By default it wraps; `scroll` keeps one row that scrolls sideways, never wraps, and runs to the screen edges. */
export function ChipGroup({ children, scroll }: { children: ReactNode; scroll?: boolean }) {
  return <div className={scroll ? "bq-chip-group-list bq-chip-group-list--scroll" : "bq-chip-group-list"}>{children}</div>;
}
