import type { ReactNode } from "react";
import { Avatar } from "./Avatar";
import { Button } from "./Button";

/** A person waiting for a seat in a full class: their place in line, avatar, name, a detail line (plan and when they joined)
 * and the small "Book anyway" button. The list keeps joining order. */
export function WaitlistRow({ position, name, detail, bookLabel, onBook, busy }: { position: number; name: string; detail?: ReactNode; bookLabel: string; onBook?: () => void; busy?: boolean }) {
  return (
    <div className="bq-waitlist-row">
      <span className="bq-waitlist-row-position">{position}</span>
      <Avatar name={name} size={36} />
      <div className="bq-waitlist-row-text">
        <div className="bq-waitlist-row-name">{name}</div>
        {detail && <div className="bq-waitlist-row-detail">{detail}</div>}
      </div>
      {onBook && (
        <Button variant="soft" size="sm" onClick={onBook} loading={busy}>
          {bookLabel}
        </Button>
      )}
    </div>
  );
}
