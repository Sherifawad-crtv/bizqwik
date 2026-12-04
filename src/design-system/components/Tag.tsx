import type { HTMLAttributes, ReactNode } from "react";

/** neutral = grey (No plan), primary = violet (PT only), next = the Next class tag, logging = amber (Ending soon), paid = green (Active), danger = red (Expired), frozen = grey ink. */
export type Tone = "neutral" | "primary" | "next" | "logging" | "settled" | "paid" | "danger" | "frozen";

/** A small pill label: Kids, a location name, Off sale, Next. */
export function Tag({ tone = "neutral", children, className, ...rest }: HTMLAttributes<HTMLSpanElement> & { tone?: Tone; children: ReactNode }) {
  return (
    <span className={["bq-tag", `bq-tone-${tone}`, className].filter(Boolean).join(" ")} {...rest}>
      {children}
    </span>
  );
}

/** A pill with a dot that says what state something is in (Logged, Paid, Active, Ending soon…). */
export function StatusBadge({ tone, children, className, ...rest }: HTMLAttributes<HTMLSpanElement> & { tone: Tone; children: ReactNode }) {
  return (
    <span className={["bq-badge", `bq-tone-${tone}`, className].filter(Boolean).join(" ")} {...rest}>
      {children}
    </span>
  );
}
