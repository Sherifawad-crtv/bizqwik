import type { ReactNode } from "react";
import { Button } from "./Button";

/** A gentle amber prompt inside a sheet or card ("Ends in 3 days", "Renew now") with one small violet button on the end. */
export function Nudge({ title, sub, action }: { title: string; sub?: ReactNode; action?: { label: string; onClick: () => void; loading?: boolean } }) {
  return (
    <div className="bq-nudge">
      <div className="bq-nudge-text">
        <div className="bq-nudge-title">{title}</div>
        {sub && <div className="bq-nudge-sub">{sub}</div>}
      </div>
      {action && (
        <Button size="sm" onClick={action.onClick} loading={action.loading}>
          {action.label}
        </Button>
      )}
    </div>
  );
}
