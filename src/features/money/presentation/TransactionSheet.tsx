import type { ActivityEntry } from "../../../shared/types";
import { Sheet } from "../../../design-system/components/Sheet";
import { Button } from "../../../design-system/components/Button";
import { useLatch } from "../../../shared/hooks/useLatch";
import { fmt, formatDateTime } from "../../../shared/format";
import { catOf, describe, metaStr } from "../../../shared/domain/activityText";
import { kindOf } from "../domain/money";
import "./TransactionSheet.css";

const METHOD: Record<string, string> = { cash: "Cash", card: "Card", instapay: "InstaPay", wallet: "Wallet" };

function Row({ k, v }: { k: string; v: string | null | undefined }) {
  if (!v) return null;
  return (
    <div className="bq-money-transaction-sheet-row">
      <span className="bq-money-transaction-sheet-key">{k}</span>
      <span className="bq-money-transaction-sheet-value">{v}</span>
    </div>
  );
}

/** One money entry in full: what it was, how it was paid, who recorded it. Only the
 * transaction: the accountant sees the client's name but never their contact details or plan. */
export function TransactionSheet({ entry, onClose }: { entry: ActivityEntry | null; onClose: () => void }) {
  const e = useLatch(entry);
  if (!e) return null;
  const kind = kindOf(e.type);
  const negative = kind === "refunds" || e.type === "wallet_expired";
  const method = METHOD[metaStr(e.meta, "payMethod") ?? ""] ?? (e.type.startsWith("wallet_") ? "Wallet" : null);
  const note = metaStr(e.meta, "note")?.replace(/^InstaPay\s*·?\s*/i, "") || null;
  return (
    <Sheet open={entry !== null} onClose={onClose}>
      <div className="bq-label">{kind === "sales" ? "SALE" : kind === "refunds" ? "REFUND" : "WALLET"}{method ? ` · ${method.toUpperCase()}` : ""}</div>
      <div className="bq-money-transaction-sheet-amount" data-negative={negative || undefined}>
        {negative ? "−" : ""}{fmt(Math.abs(e.amount ?? 0))} <span className="bq-money-transaction-sheet-currency">EGP</span>
      </div>
      <div className="bq-money-transaction-sheet-what">{describe(e)}</div>

      <Row k="TYPE" v={catOf(e.type) === "sale" ? "Sale" : kind === "refunds" ? "Refund" : "Wallet change"} />
      <Row k="CLIENT" v={e.clientName} />
      <Row k="PAID VIA" v={method} />
      <Row k="DATE & TIME" v={formatDateTime(e.at)} />
      <Row k="RECORDED BY" v={e.actorName} />
      <Row k="NOTE" v={note} />
      <Row k="REFERENCE" v={e.id.slice(0, 8).toUpperCase()} />

      <Button className="bq-mt-4" variant="quiet" fullWidth onClick={onClose}>Close</Button>
    </Sheet>
  );
}
