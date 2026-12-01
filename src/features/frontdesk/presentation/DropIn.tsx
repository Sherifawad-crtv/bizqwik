import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useSetHeader } from "../../../shared/screen/header";
import { useDropIn, useDropInClasses, usePickableClients } from "./hooks/useDropIn";
import { checkDropIn, dropInAmount, dropInSessions, effectivePay as payableWith, isNewMember, nextSessionId as firstSessionId, tenderLabel, type DropInMode, type DropInSale } from "../domain/dropIn";
import { fmt } from "../../../shared/format";
import { whenLabel } from "../../../shared/classes/classTime";
import type { ClientWithPackage } from "../../../shared/types";
import { Button } from "../../../design-system/components/Button";
import { Sheet } from "../../../design-system/components/Sheet";
import { useSheetSaved } from "../../../design-system/components/useSheetSaved";
import { Segmented } from "../../../design-system/components/Segmented";
import { ConfirmSheet } from "../../../design-system/components/ConfirmSheet";
import { TextField, SelectField } from "../../../design-system/components/FormField";
import { PaymentCards } from "./PaymentCards";
import { ClientPicker } from "../../../shared/components/ClientPicker";
import { ErrorBanner } from "../../../design-system/components/ErrorBanner";
import { useNewClient } from "./NewClientModal";
import type { PayMethod } from "../../../shared/types";
import { useNow } from "../../../shared/hooks/useNow";
import "./DropIn.css";

type Mode = DropInMode;

/** Pay-per-visit at the desk. "Class" puts a member into one class session at
 * its drop-in price (they land on the roster); "Walk-in" is a free-form entry
 * like open gym. Both are always recorded against a member — a walk-in can
 * link an existing client or add a new one (name, phone, email) on the spot,
 * so the visit lands in their history and they can sign up to the app. A
 * member who still has a group plan running gets the same "are you sure?"
 * check as the member app before being charged. */
export function DropIn({ embedded = false, initialClient = null, initialMode = "class" }: { embedded?: boolean; initialClient?: { id: string; name: string } | null; initialMode?: DropInMode } = {}) {
  useSetHeader(embedded ? null : { kicker: "FRONT DESK", title: "Drop-In" }, []);
  const [params, setParams] = useSearchParams();
  // In a modal the linked client is plain state; as a page it lives in the URL.
  const [localClient, setLocalClient] = useState<{ id: string; name: string } | null>(initialClient);
  const [mode, setMode] = useState<Mode>(initialMode);
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [classId, setClassId] = useState("");
  // The linked client lives in the URL so a check-in hand-off
  // (?client=…&name=…) survives the tab transition's remount.
  const clientId = params.get("client");
  const urlClient = clientId ? { id: clientId, name: params.get("name") ?? "Client" } : null;
  const client = embedded ? localClient : urlClient;
  const setClient = (c: { id: string; name: string } | null) => (embedded ? setLocalClient(c) : setParams(c ? { client: c.id, name: c.name } : {}, { replace: true }));
  const [pickerOpen, setPickerOpen] = useState(false);
  // Walk-in for someone who isn't a client yet: their details, sent with the sale.
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [payMethod, setPayMethod] = useState<PayMethod>("cash");
  const [done, setDone] = useState<string | null>(null);
  const { busy, error, setError, confirmPlan, closeConfirm, submit: charge, chargeAnyway } = useDropIn();

  const classes = useDropInClasses();
  const now = useNow();
  const sessions = dropInSessions(classes.data?.classes ?? [], now);
  const session = sessions.find((c) => c.id === classId) ?? null;
  // Start on the next class (the one most drop-ins are for); the desk can change it.
  const nextSessionId = firstSessionId(sessions, now);
  useEffect(() => {
    if (!classId && nextSessionId) setClassId(nextSessionId);
  }, [nextSessionId, classId]);

  // Wallet is only payable for a linked member; a brand-new one has no wallet.
  const effectivePay: PayMethod = payableWith(payMethod, !!client);
  const sale: DropInSale = { mode, client, session, adding, newName, newPhone, newEmail, category, price, pay: payMethod };
  const newMember = isNewMember(sale);

  // The amount on the button, like a till: what is about to be charged, and how.
  const amount = dropInAmount(sale);
  const tender = tenderLabel(effectivePay);

  const reset = () => {
    setCategory("");
    setPrice("");
    setClassId("");
    setClient(null);
    setPayMethod("cash");
    setAdding(false);
    setNewName("");
    setNewPhone("");
    setNewEmail("");
  };

  const sheetSaved = useSheetSaved();
  const recorded = (label: string) => {
    setDone(label);
    reset();
    // Saved and cleared: closing the sheet now has nothing to discard.
    sheetSaved();
  };
  const submit = () => charge(sale, recorded);

  return (
    <div>
      <div className="bq-flex bq-justify-center bq-mb-4">
        <Segmented
          value={mode}
          onChange={(v) => {
            setMode(v);
            setError(null);
            setDone(null);
          }}
          options={[
            { value: "class", label: "CLASS SESSION" },
            { value: "walkin", label: "WALK-IN" },
          ]}
        />
      </div>

      {done && (
        <div className="bq-frontdesk-drop-in-done">
          Drop-in recorded — {done}
        </div>
      )}

      <div className="bq-stack">
        <div className="bq-frontdesk-drop-in-member-row">
          <div className="bq-grow">
            <div className="bq-label">MEMBER</div>
            <div className="bq-frontdesk-drop-in-member-name">{client ? client.name : newMember ? "New member" : "Not linked"}</div>
          </div>
          {client || newMember ? (
            <Button className="bq-frontdesk-drop-in-member-action"
              variant="quiet"
              size="md"
              onClick={() => {
                setClient(null);
                setAdding(false);
              }}
            >
              {client ? "Remove" : "Cancel"}
            </Button>
          ) : (
            <>
              {mode === "walkin" && (
                <Button className="bq-frontdesk-drop-in-member-action" variant="quiet" size="md" onClick={() => setAdding(true)}>
                  New member
                </Button>
              )}
              <Button className="bq-frontdesk-drop-in-member-action" variant="secondary" size="md" onClick={() => setPickerOpen(true)}>
                Link member
              </Button>
            </>
          )}
        </div>

        {newMember && (
          <>
            <TextField label="FULL NAME" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Member name" autoComplete="off" />
            <TextField label="PHONE" type="tel" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} placeholder="01xxxxxxxxx" autoComplete="off" />
            <TextField label="EMAIL" type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} autoComplete="off" />
          </>
        )}

        {mode === "class" ? (
          <SelectField
            label="CLASS SESSION"
            value={classId}
            onChange={(v) => {
              setClassId(v);
              setDone(null);
            }}
            placeholder="Choose a session (next 7 days)"
            options={sessions.map((c) => ({ value: c.id, label: `${c.title} · ${whenLabel(c.startsAt)} · ${fmt(c.price)} EGP` }))}
            empty={{ title: "No class sessions in the next 7 days", body: "Classes are scheduled by the department head in Catalog → Classes. For a visit that isn't a class, use Walk-in." }}
          />
        ) : (
          <>
            <TextField
              label="SESSION"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setDone(null);
              }}
              placeholder="e.g. Open gym"
              autoComplete="off"
            />
            <TextField label="PRICE PAID · EGP" type="number" min={0} inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
          </>
        )}

        <PaymentCards size="compact" label="PAYMENT" value={effectivePay} onChange={setPayMethod} wallet={!!client} />
        {amount !== null && <div className="bq-frontdesk-drop-in-hint">{fmt(amount)} EGP, recorded as a {tender.toLowerCase()} sale{client ? ` for ${client.name}` : ""}.</div>}
      </div>

      {error && <ErrorBanner text={error} />}
      <Button className="bq-mt-4" fullWidth size="lg" disabled={busy || checkDropIn(sale) !== null} onClick={submit}>
        {busy ? "Saving…" : amount !== null ? `Charge ${fmt(amount)} EGP · ${tender}` : "Confirm drop-in"}
      </Button>

      <PickClientSheet
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onPick={(c) => {
          setClient({ id: c.id, name: c.name });
          setAdding(false);
          setPickerOpen(false);
        }}
        onWalkIn={() => {
          // A walk-in with no record yet: their details are entered right here.
          setMode("walkin");
          setClient(null);
          setAdding(true);
          setPickerOpen(false);
        }}
      />

      <ConfirmSheet
        open={confirmPlan !== null}
        onClose={closeConfirm}
        kicker="PLAN STILL RUNNING"
        title="Charge a drop-in anyway?"
        sub={confirmPlan ?? ""}
        confirmLabel="Yes, charge the drop-in"
        onConfirm={() => chargeAnyway(sale, recorded)}
      />
    </div>
  );
}

function PickClientSheet({ open, onClose, onPick, onWalkIn }: { open: boolean; onClose: () => void; onPick: (c: ClientWithPackage) => void; onWalkIn: () => void }) {
  const newClient = useNewClient();
  const { data } = usePickableClients(open);
  return (
    <Sheet open={open} onClose={onClose}>
      <div className="bq-label">DROP-IN</div>
      <div className="bq-title">Link a member</div>
      <ClientPicker clients={data?.clients ?? []} onPick={onPick} onCreate={newClient.open} onWalkIn={onWalkIn} />
      <Button className="bq-mt-2" variant="quiet" fullWidth onClick={onClose}>
        Cancel
      </Button>
      {newClient.modal}
    </Sheet>
  );
}
