import type { ButtonHTMLAttributes } from "react";

/** onSky, glass and frost are for buttons on a SkyHeader: solid white, light frosted glass, strong frosted glass. */
type Variant = "primary" | "secondary" | "quiet" | "danger" | "onSky" | "glass" | "frost";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  fullWidth?: boolean;
  size?: "md" | "lg";
  /** Working on it: the button keeps its label and size, a spinner shows over it, and it can't be pressed again. */
  loading?: boolean;
}

/** The one button. Look and behaviour (press, hover, disabled, loading) live in
 * `.bq-btn` in Button.css; this only picks the modifiers. Never swap a button's
 * label for "Saving…": pass `loading` and the label stays put. */
export function Button({ variant = "primary", fullWidth, size = "md", loading, disabled, className, children, ...rest }: ButtonProps) {
  const cls = ["bq-btn", `bq-btn--${variant}`, size === "lg" && "bq-btn--lg", fullWidth && "bq-btn--full", className].filter(Boolean).join(" ");
  return (
    <button className={cls} disabled={disabled || loading} aria-busy={loading || undefined} data-loading={loading || undefined} {...rest}>
      {children}
      {loading && <span className="bq-btn-spinner" aria-hidden />}
    </button>
  );
}
