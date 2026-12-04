import { Icon, type IconName } from "./Icon";

const ICON: Record<"error" | "info" | "success", IconName> = { error: "warning", info: "bell", success: "check" };

/** A banner under what it is about: error (soft red, the default), info (violet tint) or success (green).
 * Radius 14, 18 px icon, 13.5/600. */
export function ErrorBanner({ text, tone = "error" }: { text: string; tone?: "error" | "info" | "success" }) {
  return (
    <div className={`bq-error bq-error--${tone} bq-error--spaced`} role={tone === "error" ? "alert" : "status"}>
      <Icon name={ICON[tone]} size={18} aria-hidden />
      <span>{text}</span>
    </div>
  );
}
