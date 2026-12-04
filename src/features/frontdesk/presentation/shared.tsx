import { Button } from "../../../design-system/components/Button";
import type { ReactNode } from "react";
import "./shared.css";



/** The "see everything" link that belongs opposite a section's title (the
 * `right` of SectionHeader), never stranded under its list. */
export function SectionLink({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <Button variant="quiet" size="sm" className="bq-frontdesk-shared-section-link" onClick={onClick}>
      {children}
    </Button>
  );
}

