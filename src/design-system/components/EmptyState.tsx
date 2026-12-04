import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";
import { Button } from "./Button";

/** The one empty state used everywhere: what's missing, why/what to do next,
 * and (when the viewer can fix it) a button that does it. `bare` drops the
 * card chrome for use inside a sheet or an existing card; `compact` is the
 * one-line version for a section inside a page. */
export function EmptyState({
  icon = "inbox",
  title,
  body,
  action,
  bare = false,
  compact = false,
  testId,
}: {
  icon?: IconName;
  title: string;
  body?: ReactNode;
  action?: { label: string; onClick: () => void };
  bare?: boolean;
  /** For a section inside a page (a list in a card): one short line and one primary button, no icon, no tall box.
   * When the empty state is the page's only content, leave this off. */
  compact?: boolean;
  testId?: string;
}) {
  if (compact) {
    return (
      <div className="bq-empty-state-compact" data-testid={testId ?? "empty-state"}>
        <div className="bq-grow">
          <div className="bq-empty-state-compact-title">{title}</div>
          {body && <div className="bq-empty-state-compact-body">{body}</div>}
        </div>
        {action && (
          <Button size="md" onClick={action.onClick}>
            {action.label}
          </Button>
        )}
      </div>
    );
  }
  return (
    <div className="bq-empty-state-root"

      data-testid={testId ?? "empty-state"}
      style={{ background: bare ? "transparent" : "var(--color-bg-surface-primary-default)", padding: bare ? "var(--space-4) var(--space-2)" : "var(--space-6) var(--space-5) var(--space-5)" }}
    >
      <span className="bq-empty-state-icon">
        <Icon name={icon} size={22} />
      </span>
      <div className="bq-empty-state-title">{title}</div>
      {body && <div className="bq-empty-state-body">{body}</div>}
      {action && (
        <Button className="bq-mt-2" variant="soft" size="sm" onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </div>
  );
}
