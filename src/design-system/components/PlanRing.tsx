const R = 18;
const C = 2 * Math.PI * R;

/** How much of a plan is left, as a ring with a short text in the middle (a client card's left side).
 * `value` is 0 to 1; without it the ring is an empty track. tone: primary, warning (nearly out),
 * danger (ended), none. The ring starts at the top and fills the way the language reads. */
export function PlanRing({ value, text, tone = "primary", size = 46, label }: { value?: number; text: string; tone?: "primary" | "warning" | "danger" | "none"; size?: number; label?: string }) {
  const shown = value === undefined ? 0 : Math.max(0, Math.min(1, value));
  return (
    <span className="bq-plan-ring" data-tone={tone} style={{ width: size, height: size }} role="img" aria-label={label ?? text}>
      <svg viewBox="0 0 44 44" className="bq-plan-ring-svg" aria-hidden>
        <circle className="bq-plan-ring-track" cx="22" cy="22" r={R} />
        {shown > 0 && <circle className="bq-plan-ring-bar" cx="22" cy="22" r={R} strokeDasharray={`${C * shown} ${C}`} />}
      </svg>
      <span className="bq-plan-ring-text">{text}</span>
    </span>
  );
}
