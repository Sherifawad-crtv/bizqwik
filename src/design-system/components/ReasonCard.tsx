import type { ReactNode } from "react";
import type { IconName } from "./Icon";
import { IconTile, type IconTileTone } from "./IconTile";

/** Why something can't happen, said calmly: an icon tile, one statement ("Her 10-Class Bundle is used up") and a detail line.
 * Neutral and never red for normal business states (a plan that ended is not an error). */
export function ReasonCard({ icon, tone = "neutral", title, detail }: { icon: IconName; tone?: IconTileTone; title: string; detail?: ReactNode }) {
  return (
    <div className="bq-reason-card">
      <IconTile icon={icon} tone={tone} />
      <div className="bq-reason-card-text">
        <div className="bq-reason-card-title">{title}</div>
        {detail && <div className="bq-reason-card-detail">{detail}</div>}
      </div>
    </div>
  );
}
