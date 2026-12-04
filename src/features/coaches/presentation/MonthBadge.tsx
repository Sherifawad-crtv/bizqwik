import { StatusBadge, type Tone } from "../../../design-system/components/Tag";
import { useT } from "../../../shared/i18n/i18n";
import type { Badge } from "../domain/team";

// Logging is grey, awaiting pay a violet tint, paid green: no amber anywhere on the founder's screens.
const TONE: Record<Badge, Tone> = { logging: "neutral", awaiting: "settled", partPaid: "settled", paid: "paid" };
const KEY = { logging: "status.logging", awaiting: "status.awaiting", partPaid: "status.partPaid", paid: "status.paid" } as const;

/** A coach month's status: Logging, Awaiting pay, Part paid or Paid. */
export function MonthBadge({ badge }: { badge: Badge }) {
  const { t } = useT();
  return <StatusBadge tone={TONE[badge]} data-testid="month-badge" data-badge={badge}>{t(KEY[badge])}</StatusBadge>;
}
