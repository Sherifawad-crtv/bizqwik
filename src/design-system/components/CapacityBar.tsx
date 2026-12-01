import { cx } from "../cx";
import "./CapacityBar.css";

/** A thin bar showing how much of something is used or left (a plan's sessions, a class's seats).
 * `value` is the filled share, 0 to 1. `tone="warning"` when it is nearly out. */
export function CapacityBar({ value, tone = "primary", label, className }: { value: number; tone?: "primary" | "warning"; label: string; className?: string }) {
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className={cx("bq-capacity-bar", className)} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v * 100)} data-tone={tone}>
      <div className="bq-capacity-bar-fill" style={{ width: `${v * 100}%` }} />
    </div>
  );
}
