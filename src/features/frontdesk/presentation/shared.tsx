import { Button } from "../../../design-system/components/Button";
import type { ReactNode } from "react";
import { Icon } from "../../../design-system/components/Icon";
import "./shared.css";



/** The "see everything" link that belongs opposite a section's title (the
 * `right` of SectionHeader), never stranded under its list. */
export function SectionLink({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <Button variant="quiet" size="md" onClick={onClick}>
      {children} <Icon name="chevron-right" size={16} />
    </Button>
  );
}

