import { useFrozen, useMountedThroughExit } from "../../../shared/hooks/useLatch";
import { RowMenu } from "../../../design-system/components/RowMenu";
import { useEffect, useState } from "react";
import { useLatch } from "../../../shared/hooks/useLatch";
import { useSheetSuccess } from "../../../design-system/components/useSheetSuccess";
import { fmt } from "../../../shared/format";
import type { GroupPlanType, GroupPlanTypeKind } from "../../../shared/types";
import { CategoryPill } from "../../../shared/category";
import { LocationField, LocationPill, useCurrentLocation, useLocations } from "../../../shared/session/locations";
import { Segmented } from "../../../design-system/components/Segmented";
import { Button } from "../../../design-system/components/Button";
import { BuilderPage } from "../../../design-system/components/BuilderPage";
import { ConfirmSheet } from "../../../design-system/components/ConfirmSheet";
import { TextField, SelectField } from "../../../design-system/components/FormField";
import { Spinner } from "../../../design-system/components/Spinner";
import { useAuth } from "../../../shared/session/auth";
import { EmptyRow } from "./shared";
import { SectionHeader } from "../../../design-system/components/SectionHeader";
import { MotionList } from "../../../design-system/components/MotionList";
import { Tag } from "../../../design-system/components/Tag";
import { checkPlan, plansOnSale, sharedSplit } from "../domain/catalog";
import { useCatalogHere, usePlanActions, usePlanTypes } from "./hooks/useCatalog";
import "./Plans.css";

export function PlansPanel({ solo }: { solo?: boolean }) {
  const planTypes = usePlanTypes();
  const { remove } = usePlanActions();
  const locations = useLocations();
  const catalogHere = useCatalogHere();
  const [editing, setEditing] = useState<{ kind: GroupPlanTypeKind; planType: GroupPlanType | null } | null>(null);
  const [deleting, setDeleting] = useState<GroupPlanType | null>(null);
  const shownDeleting = useLatch(deleting);

  if (!planTypes) return <Spinner />;

  const section = (kind: GroupPlanTypeKind, title: string, empty: string) => {
    // Plans taken off sale are gone from the list; people who hold one keep it.
    const rows = plansOnSale(planTypes, kind, catalogHere);
    return (
      <div className="bq-mb-6">
        <SectionHeader
          count={rows.length}
          right={
            <Button className="bq-catalog-plans-add-btn" size="md" onClick={() => setEditing({ kind, planType: null })}>
              + {kind === "membership" ? "Membership" : "Bundle"}
            </Button>
          }
        >
          {title}
        </SectionHeader>
        <div className="bq-panel">
          <MotionList>
{rows.map((p, i) => (
            <div key={p.id} className={`bq-listrow ${!(i === rows.length - 1) ? "bq-listrow--divider" : ""}`} style={{ opacity: p.active ? 1 : 0.6 }}>
              <div className="bq-grow">
                <div className="bq-flex bq-items-center bq-gap-2">
                  <span className="bq-catalog-plans-plan-name">{p.name}</span>
                  <CategoryPill name={p.name} />
                  <LocationPill locations={locations} id={p.locationId} />
                  {!p.active && <Tag>OFF SALE</Tag>}
                </div>
                <div className="bq-note">
                  {fmt(p.price)} EGP · {p.kind === "bundle" ? `${p.credits} classes${p.sharedSeats ? ` shared by ${p.sharedSeats}` : ""} · ` : "all classes · "}
                  {p.durationMonths} month{p.durationMonths === 1 ? "" : "s"}
                  {p.invitationsAllowance > 0 ? ` · ${p.invitationsAllowance} guest pass${p.invitationsAllowance === 1 ? "" : "es"}` : ""}
                </div>
              </div>
              <RowMenu label={`${p.name} actions`} items={[{ label: "Edit", icon: "pencil", onClick: () => setEditing({ kind, planType: p }) }, { label: "Delete", icon: "trash", danger: true, onClick: () => setDeleting(p) }]} />
            </div>
          ))}
</MotionList>
          {rows.length === 0 && <EmptyRow text={empty} action={{ label: kind === "bundle" ? "+ New class bundle" : "+ New membership", onClick: () => setEditing({ kind, planType: null }) }} />}
        </div>

      </div>
    );
  };

  return (
    <div>
      {!solo && section("membership", "Memberships", solo ? "No memberships yet. A membership covers every class at its location for the months you choose." : "No memberships yet. A membership covers every class for the months you choose.")}
      {section("bundle", solo ? "Packages" : "Class bundles", solo ? "No packages yet. A package is a number of classes valid for 1 or 3 months; one class is used each day the member checks in." : "No bundles yet. A bundle is a pack of sessions: one is used each day the member checks in.")}
      {!solo && <div className="bq-catalog-plans-membership-note">
        Each class's monthly is set on the class itself. A member holds one group plan at a time, and a new one can only be bought once the current one is finished.
      </div>}

      <PlanTypeSheet open={editing !== null} kind={editing?.kind ?? "membership"} planType={editing?.planType ?? null} onClose={() => setEditing(null)} />
      {shownDeleting && (
        <ConfirmSheet
          open={!!deleting}
          onClose={() => setDeleting(null)}
          kicker="DELETE PLAN"
          title={`Delete ${shownDeleting.name}?`}
          sub="Only possible if it has never been sold — otherwise take it off sale instead."
          confirmLabel="Delete plan"
          danger
          onConfirm={async () => {
            await remove(shownDeleting.id);
          }}
        />
      )}
    </div>
  );
}

// Her packages are valid for 1 month or 3 months.
const SOLO_MONTH_OPTIONS = [
  { value: "1", label: "1 month" },
  { value: "3", label: "3 months" },
];

const MONTH_OPTIONS = Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: `${i + 1} month${i === 0 ? "" : "s"}` }));

export function PlanTypeSheet({ open, kind: kindProp, planType: planTypeProp, onClose }: { open: boolean; kind: GroupPlanTypeKind; planType: GroupPlanType | null; onClose: () => void }) {
  const mounted = useMountedThroughExit(open);
  const kind = useFrozen(open, kindProp);
  const planType = useFrozen(open, planTypeProp);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [months, setMonths] = useState("1");
  const [credits, setCredits] = useState("");
  const [invitations, setInvitations] = useState("");
  const [shared, setShared] = useState("1");
  const [onSale, setOnSale] = useState<"on" | "off">("on");
  const { orgMode: sheetMode } = useAuth();
  const sheetSolo = sheetMode === "solo";
  const [locationId, setLocationId] = useState<string | null>(null);
  const locations = useLocations();
  const { current } = useCurrentLocation();
  const { save: savePlan, busy, error, setError } = usePlanActions();
  const { confirmed, iconIn, showSuccess } = useSheetSuccess(open, onClose, { quiet: true });
  const isBundle = kind === "bundle";

  useEffect(() => {
    if (open) {
      setName(planType?.name ?? "");
      setPrice(planType ? String(planType.price) : "");
      setMonths(String(planType?.durationMonths ?? 1));
      setCredits(planType?.credits != null ? String(planType.credits) : "");
      setInvitations(planType ? String(planType.invitationsAllowance) : "");
      setShared(String(planType?.sharedSeats ?? 1));
      setOnSale(planType && !planType.active ? "off" : "on");
      setLocationId(planType ? (planType.locationId ?? null) : (current?.id ?? null));
      setError(null);
    }
    // Deliberate: Reset the form when the sheet opens or its subject changes; the default location is read at that moment (a late-arriving location must not wipe the form).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, planType]);

  if (!mounted) return null;

  const save = async () => {
    const form = { kind, name, price, months, credits, invitations, shared, locationId };
    if (await savePlan(planType, form, locations.length > 0, onSale === "on")) showSuccess();
  };

  const noun = isBundle ? "bundle" : "membership";
  const split = sharedSplit(credits, price, shared);
  return (
    <BuilderPage
      open={open}
      onClose={onClose}
      kicker={planType ? `EDIT ${noun.toUpperCase()}` : isBundle ? "NEW CLASS BUNDLE" : "NEW MEMBERSHIP"}
      title={planType ? planType.name : isBundle ? "New bundle" : "New membership"}
      busy={busy}
      canSave={checkPlan({ kind, name, price, months, credits, invitations, shared, locationId }, locations.length > 0).ok}
      error={error}
      saveLabel={planType ? "Save changes" : `Create ${noun}`}
      onSave={save}
      confirmed={confirmed}
      successLabel={planType ? "Plan updated" : `${isBundle ? "Bundle" : "Membership"} created`}
      iconIn={iconIn}
      footnote={
        <>
          {isBundle ? "One session is used each day the member checks in (booking a class only reserves the spot). " : "Covers every class. "}
          Runs from the day it's bought. Changes apply to future sales only.
        </>
      }
      sections={[
        {
          id: "basic",
          label: "Basic details",
          title: "Basic details",
          hint: "What it is called and what it includes.",
          children: (
            <>
              <TextField label="NAME" value={name} onChange={(e) => setName(e.target.value)} placeholder={isBundle ? "10-Class Pack" : "All-Access · 3 Months"} />
              <LocationField locations={locations} value={locationId} onChange={setLocationId} />
              {isBundle && <TextField label="CLASSES INCLUDED" type="number" min={1} value={credits} onChange={(e) => setCredits(e.target.value)} placeholder="10" />}
              {isBundle && (
                <SelectField label="SHARED BY" value={shared} onChange={setShared} options={[{ value: "1", label: "One person" }, { value: "2", label: "2 people" }, { value: "3", label: "3 people" }, { value: "4", label: "4 people" }]} />
              )}
              {isBundle && Number(shared) > 1 && (
                <div className="bq-catalog-plans-sheet-split-note">
                  {split ? `Each person gets ${split.classes} classes and ${fmt(split.price)} EGP of the price, valid for the months below.` : "Classes and price are split evenly. Classes must divide evenly."} Sold at the desk to everyone at once.
                </div>
              )}
            </>
          ),
        },
        {
          id: "pricing",
          label: "Pricing and duration",
          title: "Pricing and duration",
          hint: "What it costs and how long it runs.",
          children: (
            <>
              <TextField label="PRICE · EGP" type="number" min={0} inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
              <SelectField label={isBundle ? "VALID FOR" : "LENGTH"} value={months} options={sheetSolo ? SOLO_MONTH_OPTIONS : MONTH_OPTIONS} onChange={setMonths} />
            </>
          ),
        },
        {
          id: "settings",
          label: "Settings",
          title: "Settings",
          hint: "Guest passes and whether it can be sold.",
          children: (
            <>
              <TextField label="GUEST PASSES INCLUDED" type="number" min={0} value={invitations} onChange={(e) => setInvitations(e.target.value)} placeholder="0" />
              {planType && (
                <Segmented
                  value={onSale}
                  onChange={setOnSale}
                  options={[
                    { value: "on", label: "ON SALE" },
                    { value: "off", label: "OFF SALE" },
                  ]}
                />
              )}
            </>
          ),
        },
      ]}
    />
  );
}
