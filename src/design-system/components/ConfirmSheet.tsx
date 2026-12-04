import { useState } from "react";
import { Sheet } from "./Sheet";
import { Button } from "./Button";
import { SheetSuccessIcon } from "./SheetSuccessIcon";
import { useSheetSuccess } from "./useSheetSuccess";

interface ConfirmSheetProps {
  open: boolean;
  onClose: () => void;
  kicker: string;
  title: string;
  sub?: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => Promise<void>;
  /** A short recap of what is about to happen: label and value pairs, shown above the button. */
  recap?: { label: string; value: string }[];
  /** The Cancel button's words (the app's language). */
  cancelLabel?: string;
}

export function ConfirmSheet({ open, onClose, kicker, title, sub, confirmLabel, danger, onConfirm, recap, cancelLabel = "Cancel" }: ConfirmSheetProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { confirmed, iconIn, showSuccess, cancelPending } = useSheetSuccess(open, onClose);

  const go = async () => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
      showSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  const handleClose = () => {
    cancelPending();
    onClose();
  };

  return (
    <Sheet open={open} onClose={handleClose}>
      {confirmed ? (
        <SheetSuccessIcon label={confirmLabel} iconIn={iconIn} />
      ) : (
        <>
          <div className="bq-label">{kicker}</div>
          <div className="bq-confirm-sheet-title">{title}</div>
          {sub && <div className="bq-confirm-sheet-meta">{sub}</div>}
          {recap && recap.length > 0 && (
            <dl className="bq-confirm-sheet-recap">
              {recap.map((r) => (
                <div key={r.label} className="bq-confirm-sheet-recap-row">
                  <dt>{r.label}</dt>
                  <dd className="tabular">{r.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {error && (
            <div className="bq-rise bq-confirm-sheet-error">
              {error}
            </div>
          )}
          <Button loading={busy} variant={danger ? "danger" : "primary"} fullWidth size="lg" disabled={busy} onClick={go}>
            {confirmLabel}
          </Button>
          <Button className="bq-mt-2" variant="quiet" fullWidth onClick={handleClose} disabled={busy}>
            {cancelLabel}
          </Button>
        </>
      )}
    </Sheet>
  );
}
