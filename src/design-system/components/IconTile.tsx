import { Icon, type IconName } from "./Icon";

export type IconTileTone = "default" | "ok" | "bad" | "warn" | "class" | "neutral";

/** The small rounded square that holds an icon at the start of a row or card. md 36, sm 30 (history rows), lg 48 (empty states).
 * Tones: default violet tint, ok green (check-in), bad red (refund), warn amber (ending soon), class violet (a class), neutral grey (wallet, points). */
export function IconTile({ icon, tone = "default", size = "md", solid }: { icon: IconName; tone?: IconTileTone; size?: "sm" | "md" | "lg"; solid?: boolean }) {
  return (
    <span className={`bq-icon-tile bq-icon-tile--${size} bq-icon-tile--${tone}`} aria-hidden>
      <Icon name={icon} size={size === "sm" ? 16 : size === "lg" ? 24 : 18} solid={solid} />
    </span>
  );
}
