import { useEffect, useState } from "react";
import { fmt, monthShort, todayIso } from "../../../shared/format";
import { Button } from "../../../design-system/components/Button";
import { Sheet } from "../../../design-system/components/Sheet";
import { Segmented } from "../../../design-system/components/Segmented";
import { TextField } from "../../../design-system/components/FormField";
import { useSheetSuccess } from "../../../design-system/components/useSheetSuccess";
import { useMountedThroughExit } from "../../../shared/hooks/useLatch";
import { SheetSuccessIcon } from "../../../design-system/components/SheetSuccessIcon";
import { checkPayment, leftAfter as leftAfterPaying, quickAmounts } from "../domain/payroll";
import { usePayment } from "./hooks/useCoaches";
import type { Rollup } from "../../../shared/types";
import "./PaySheet.css";

/** Record a payment against a settled month: any amount up to what's left. */
export function RecordPaymentSheet({ open, onClose, row, month }: { open: boolean; onClose: () => void; row: Rollup; month: string }) {
  const mounted = useMountedThroughExit(open);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayIso());
  const [method, setMethod] = useState<"cash" | "bank" | "instapay">("cash");
  const [note, setNote] = useState("");
  const { pay, busy, error, setError } = usePayment(row.coachId, month);
  const { confirmed, iconIn, showSuccess } = useSheetSuccess(open, onClose);
  const [doneLabel, setDoneLabel] = useState("Payment recorded");

  const reset = () => {
    setAmount(String(row.remaining));
    setDate(todayIso());
    setMethod("cash");
    setNote("");
    setError(null);
  };
  // Deliberate: Reset the form only when the sheet opens or its subject changes; re-running on every prop change would wipe what's being typed.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (open) reset(); }, [open]);
  if (!mounted) return null;

  const amt = Number(amount);
  const leftAfter = leftAfterPaying(row.remaining, amount);
  const checked = checkPayment(amount, date, row.remaining, todayIso());
  const submit = async () => {
    if (!checked.ok) return setError(checked.error);
    const remaining = await pay({ amount: checked.value.amount, date, method, note: note.trim() || undefined });
    if (remaining === null) return;
    setDoneLabel(remaining <= 0 ? "Fully paid" : `Paid · ${fmt(remaining)} EGP left`);
    showSuccess();
  };

  return (
    <Sheet open={open} onClose={busy ? () => {} : onClose}>
      {confirmed ? (
        <SheetSuccessIcon label={doneLabel} iconIn={iconIn} />
      ) : (
        <>
          <div className="bq-label">RECORD PAYMENT</div>
          <div className="bq-coaches-pay-sheet-title">Pay {row.name}</div>
          <div className="bq-coaches-pay-sheet-summary">
            {fmt(row.total)} EGP for {monthShort(month)} · {fmt(row.paidAmount)} paid · {fmt(row.remaining)} left
          </div>
          <div className="bq-flex bq-col bq-gap-3">
            <TextField label="AMOUNT (EGP)" value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" />
            <div className="bq-flex bq-gap-2 bq-wrap">
              {quickAmounts(row)
                .map((q) => ({ label: `${q.kind} ${fmt(q.value)}`, value: q.value }))
                .map((q) => (
                  <button key={q.label} type="button" className="bq-scale bq-coaches-pay-sheet-quick-amount" onClick={() => setAmount(String(q.value))}>
                    {q.label}
                  </button>
                ))}
            </div>
            <TextField label="DATE PAID" type="date" value={date} max={todayIso()} onChange={(e) => setDate(e.target.value)} />
            <div>
              <div className="bq-coaches-pay-sheet-method-label">METHOD</div>
              <Segmented value={method} onChange={(v) => setMethod(v as "cash" | "bank" | "instapay")} options={[{ value: "cash", label: "CASH" }, { value: "bank", label: "BANK" }, { value: "instapay", label: "INSTAPAY" }]} />
            </div>
            <TextField label="NOTE (OPTIONAL)" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. group sessions" />
          </div>
          <div className="bq-coaches-pay-sheet-left-after">
            {Number.isFinite(leftAfter) && leftAfter > 0 ? `${fmt(leftAfter)} EGP will still be left to pay.` : leftAfter === 0 ? "This pays the month in full." : ""} The coach is notified.
          </div>
          {/* Why Record payment is off, said as soon as the amount or date is wrong. */}
          {!checked.ok && amount.trim() !== "" && <div className="bq-error bq-error--spaced bq-rise">{checked.error}</div>}
          {error && <div className="bq-error bq-error--spaced bq-rise">{error}</div>}
          <Button className="bq-mt-4" fullWidth size="lg" disabled={busy || !checked.ok} onClick={submit}>
            {busy ? "Working…" : `Record payment · ${Number.isFinite(amt) && amt > 0 ? fmt(amt) : "0"} EGP`}
          </Button>
          <Button className="bq-mt-2" variant="quiet" fullWidth onClick={onClose} disabled={busy}>Cancel</Button>
        </>
      )}
    </Sheet>
  );
}
