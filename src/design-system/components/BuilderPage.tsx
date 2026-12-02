import { useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useIsMobile } from "../hooks/useIsMobile";
import { Button } from "./Button";
import { Sheet } from "./Sheet";
import { SheetSuccessIcon } from "./SheetSuccessIcon";
import "./BuilderPage.css";

export interface BuilderSection {
  id: string;
  /** The name in the left nav. */
  label: string;
  /** The heading over the section's card on a desktop page. */
  title: string;
  hint?: string;
  children: ReactNode;
}

/** The editor for something with several fields (a plan, a PT bundle). On a phone it is the usual bottom sheet with
 * the fields stacked. On a desktop it is a full page: Close and Save along the top, a small section nav on the left
 * (Basic details, Pricing…), and each section as its own card. Same fields, same save, only the room changes. */
export function BuilderPage({
  open,
  onClose,
  kicker,
  title,
  sections,
  error,
  busy,
  canSave = true,
  saveLabel,
  onSave,
  confirmed,
  successLabel,
  iconIn,
  footnote,
}: {
  open: boolean;
  onClose: () => void;
  kicker: string;
  title: string;
  sections: BuilderSection[];
  error?: string | null;
  busy: boolean;
  /** The fields are valid: Save stays disabled until they are. */
  canSave?: boolean;
  saveLabel: string;
  onSave: () => void;
  /** The save went through: show the check for a moment (the sheet hook drives this). */
  confirmed: boolean;
  successLabel: string;
  iconIn: boolean;
  /** A line under the fields (what changes apply to). */
  footnote?: ReactNode;
}) {
  const isMobile = useIsMobile();
  const [active, setActive] = useState(sections[0]?.id);

  if (isMobile) {
    return (
      <Sheet open={open} onClose={busy ? () => {} : onClose}>
        {confirmed ? (
          <SheetSuccessIcon label={successLabel} iconIn={iconIn} />
        ) : (
          <>
            <div className="bq-label">{kicker}</div>
            <div className="bq-title">{title}</div>
            <div className="bq-flex bq-col bq-gap-3">{sections.map((s) => <div key={s.id} className="bq-builder-page-flat">{s.children}</div>)}</div>
            {footnote && <div className="bq-builder-page-footnote">{footnote}</div>}
            {error && <div className="bq-error bq-error--spaced bq-rise">{error}</div>}
            <Button className="bq-mt-4" fullWidth size="lg" disabled={busy || !canSave} onClick={onSave}>
              {busy ? "Saving…" : saveLabel}
            </Button>
            <Button className="bq-mt-2" variant="secondary" fullWidth onClick={onClose} disabled={busy}>
              Cancel
            </Button>
          </>
        )}
      </Sheet>
    );
  }

  if (!open) return null;
  const go = (id: string) => {
    setActive(id);
    document.getElementById(`bq-builder-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  return createPortal(
    <div className="bq-builder-page" role="dialog" aria-modal="true" aria-label={title}>
      <div className="bq-builder-page-bar">
        <div className="bq-builder-page-bar-title">
          <span className="bq-label">{kicker}</span>
          <span className="bq-builder-page-bar-name">{title}</span>
        </div>
        <Button variant="secondary" size="md" onClick={onClose} disabled={busy}>
          Close
        </Button>
        <Button size="md" onClick={onSave} disabled={busy || confirmed || !canSave}>
          {busy ? "Saving…" : saveLabel}
        </Button>
      </div>
      {confirmed ? (
        <div className="bq-builder-page-done">
          <SheetSuccessIcon label={successLabel} iconIn={iconIn} />
        </div>
      ) : (
        <div className="bq-builder-page-body">
          <nav className="bq-builder-page-nav bq-card" aria-label="Sections">
            {sections.map((s) => (
              <button key={s.id} type="button" className="bq-plain bq-builder-page-nav-item" data-on={s.id === active || undefined} onClick={() => go(s.id)}>
                {s.label}
              </button>
            ))}
          </nav>
          <div className="bq-builder-page-sections">
            {sections.map((s) => (
              <section key={s.id} id={`bq-builder-${s.id}`} className="bq-builder-page-section">
                <h2 className="bq-builder-page-section-title">{s.title}</h2>
                {s.hint && <p className="bq-builder-page-section-hint">{s.hint}</p>}
                <div className="bq-card bq-builder-page-card">{s.children}</div>
              </section>
            ))}
            {footnote && <div className="bq-builder-page-footnote">{footnote}</div>}
            {error && <div className="bq-error bq-error--spaced bq-rise">{error}</div>}
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
}
