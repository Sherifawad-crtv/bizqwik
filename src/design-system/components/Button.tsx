import type { ButtonHTMLAttributes, ReactNode } from "react";

/** primary is the one violet action; secondary is white (on the canvas), tonal is grey (on white), soft is the small violet-tint one,
 * quiet is violet text only, danger is solid red (refunds). onSky, glass and frost are for buttons on a SkyHeader:
 * solid white, light frosted glass, strong frosted glass. */
type Variant = "primary" | "secondary" | "tonal" | "soft" | "quiet" | "danger" | "onSky" | "glass" | "frost";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  fullWidth?: boolean;
  /** md is the full-size button; sm is the small one (38) for inside a row or card; lg and tall are 60 tall. */
  size?: "sm" | "md" | "lg" | "tall";
  /** A second, smaller line under the label that says what pressing it does ("Uses 1 class"). Makes the button tall. */
  sub?: ReactNode;
  /** Working on it: the button keeps its label and size, a spinner shows over it, and it can't be pressed again. */
  loading?: boolean;
}

/** The one button. Look and behaviour (press, hover, disabled, loading) live in
 * `.bq-btn` in Button.css; this only picks the modifiers. Never swap a button's
 * label for "Saving…": pass `loading` and the label stays put. */
export function Button({ variant = "primary", fullWidth, size = "md", sub, loading, disabled, className, children, ...rest }: ButtonProps) {
  const tall = sub != null || size === "tall" || size === "lg";
  const cls = ["bq-btn", `bq-btn--${variant}`, size === "sm" && "bq-btn--sm", tall && "bq-btn--tall", fullWidth && "bq-btn--full", className].filter(Boolean).join(" ");
  return (
    <button className={cls} disabled={disabled || loading} aria-busy={loading || undefined} data-loading={loading || undefined} {...rest}>
      {sub != null ? (
        <span className="bq-btn-stack">
          <span>{children}</span>
          <small className="bq-btn-sub">{sub}</small>
        </span>
      ) : (
        children
      )}
      {loading && <span className="bq-btn-spinner" aria-hidden />}
    </button>
  );
}
