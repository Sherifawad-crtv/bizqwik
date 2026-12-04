import { Icon } from "./Icon";

export type Attendance = "none" | "here" | "no-show";

/** The circle on a class roster row. Empty ring: not marked. Green check: here (tap again to undo). Red ✕: no-show.
 * One tap per person; no-show is set from the row's menu or in bulk. */
export function AttendanceToggle({ state, onToggle, disabled, label }: { state: Attendance; onToggle: () => void; disabled?: boolean; label: string }) {
  return (
    <button type="button" className="bq-attendance" data-state={state} onClick={onToggle} disabled={disabled} aria-pressed={state === "here"} aria-label={label}>
      {state === "here" && <Icon name="check" size={18} solid />}
      {state === "no-show" && <Icon name="close" size={16} />}
    </button>
  );
}
