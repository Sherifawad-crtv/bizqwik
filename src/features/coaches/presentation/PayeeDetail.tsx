import { EmptyState } from "../../../design-system/components/EmptyState";
import { useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useSetHeader } from "../../../shared/screen/header";
import { dateLabel, egp, fmt, formatDateTime, monthShort } from "../../../shared/format";
import { MoneyHero } from "../../../design-system/components/MoneyHero";
import { Avatar } from "../../../design-system/components/Avatar";
import { Button } from "../../../design-system/components/Button";
import { Icon } from "../../../design-system/components/Icon";
import { Spinner } from "../../../design-system/components/Spinner";
import { isPartPaid, stateLabel } from "../domain/payroll";
import { CURRENT_MONTH, usePayeeMonth } from "./hooks/useCoaches";
import { PackageStatusPill } from "../../../shared/components/PackageStatusPill";
import type { PackageWithNames } from "../domain/types";
import { useBackAction } from "../../../shared/screen/floatingActions";
import { useIsMobile } from "../../../design-system/hooks/useIsMobile";
import { Num } from "../../../design-system/components/Num";
import { RecordPaymentSheet } from "./PaySheet";
import "./PayeeDetail.css";

const METHOD_LABELS: Record<string, string> = { cash: "Cash", bank: "Bank", instapay: "InstaPay", other: "Recorded earlier" };

function PackageRow({ pkg }: { pkg: PackageWithNames }) {
  return (
    <div className="bq-card bq-card--sm bq-mb-2">
      <div className="bq-flex bq-items-center bq-justify-between bq-gap-2 bq-mb-1-5">
        <span className="bq-coaches-payee-detail-package-client">{pkg.clientName}</span>
        <PackageStatusPill status={pkg.status} />
      </div>
      <div className="bq-coaches-payee-detail-package-info">
        {pkg.bundleName} · Sold {dateLabel(pkg.purchaseDate)}
      </div>
      <div className="bq-coaches-payee-detail-package-money">
        {egp(pkg.priceAtSale)} paid · {egp(pkg.coachCutAtSale)} coach cut
      </div>
    </div>
  );
}

export function PayeeDetail() {
  const { coachId } = useParams<{ coachId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const nav = (location.state as { month?: string; from?: "pay" | "history" } | null) ?? {};
  const month = nav.month ?? CURRENT_MONTH;
  const backTo = nav.from === "history" ? { path: "/history", label: "History" } : { path: "/pay", label: "To Pay" };
  useBackAction(() => navigate(backTo.path));
  const isMobile = useIsMobile();
  const [paying, setPaying] = useState(false);
  const id = coachId ?? "";

  const data = usePayeeMonth(id, month);

  useSetHeader({ kicker: monthShort(month), title: data?.row?.name ?? "Payee" }, [month, data?.row?.name]);

  if (!data) return <Spinner />;
  if (!data.row) return null;
  const { row, packages, payments } = data;

  return (
    <div>
      {!isMobile && (
      <button className="bq-coaches-payee-detail-back"
        onClick={() => navigate(backTo.path)}
      >
        <Icon name="chevron-left" size={16} /> {backTo.label}
      </button>
      )}

      <div className="bq-flex bq-items-center bq-gap-3 bq-mb-4">
        <Avatar name={row.name} size={44} src={row.avatarUrl} />
        <div>
          <div className="bq-coaches-payee-detail-name">{row.name}</div>
          <div className="bq-note">{row.tierName ?? "No tier"} · {row.email}</div>
        </div>
      </div>

      <MoneyHero
        label="MONTH TOTAL · EGP"
        value={<Num value={row.total} />}
        stats={[
          { k: "GROUP", v: `${fmt(row.groupTotal)} EGP` },
          { k: "PRIVATE", v: `${fmt(row.privateTotal)} EGP` },
          { k: "STATE", v: stateLabel(row) },
        ]}
      />

      <div className="bq-card bq-coaches-payee-detail-section">
        <div className="bq-label">WHERE IT'S COMING FROM</div>
        <div className="bq-mt-3">
          <div className="bq-coaches-payee-detail-line-label">GROUP SESSIONS</div>
          <div className="tabular bq-coaches-payee-detail-line-sum">
            {row.count} × {fmt(row.rate)} EGP = {egp(row.groupTotal)}
          </div>
        </div>
        <div className="bq-mt-3">
          <div className="bq-coaches-payee-detail-line-label">PRIVATE TRAINING</div>
          <div className="tabular bq-coaches-payee-detail-line-sum">
            {row.packageCount} {row.packageCount === 1 ? "package" : "packages"} = {egp(row.privateTotal)}
          </div>
        </div>
      </div>

      <div className="bq-card bq-coaches-payee-detail-section">
        <div className="bq-label">PAYMENT RECORD</div>
        {[
          ["Month", monthShort(month)],
          ["Settled", row.settledAt ? formatDateTime(row.settledAt) : "Not settled yet"],
          ["Paid", row.state === "paid" ? `${fmt(row.total)} EGP${row.paidAt ? ` · ${formatDateTime(row.paidAt)}` : ""}` : row.paidAmount > 0 ? `${fmt(row.paidAmount)} of ${fmt(row.total)} EGP` : "Not paid yet"],
          ...(row.state === "settled" ? [["Still to pay", `${fmt(row.remaining)} EGP`]] : []),
        ].map(([k, v]) => (
          <div className="bq-flex bq-items-baseline bq-gap-2 bq-mt-2" key={k}>
            <span className="bq-coaches-payee-detail-line-label">{k}</span>
            <span className="tabular bq-coaches-payee-detail-value">{v}</span>
          </div>
        ))}
        {payments.length > 0 && (
          <div className="bq-coaches-payee-detail-payments">
            <div className="bq-label">PAYMENTS</div>
            {payments.map((p) => (
              <div className="bq-flex bq-items-baseline bq-gap-2 bq-mt-2" key={p.id}>
                <span className="bq-min-w-0">
                  <span className="bq-coaches-payee-detail-payment-when">{dateLabel(p.paidOn)} · {METHOD_LABELS[p.method] ?? p.method}</span>
                  {p.note && <span className="bq-coaches-payee-detail-payment-note">{p.note}</span>}
                </span>
                <span className="tabular bq-coaches-payee-detail-value">{fmt(p.amount)} EGP</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {row.state === "settled" && (
        <Button className="bq-mb-4" fullWidth size="lg" onClick={() => setPaying(true)}>
          {isPartPaid(row) ? "Record another payment" : "Record payment"}
        </Button>
      )}

      <div className="bq-coaches-payee-detail-packages-header">
        <span className="bq-h2">Private training</span>
        <span className="bq-note">{packages.length} sold this month</span>
      </div>

      {packages.length === 0 ? (
        <EmptyState icon="clients" title="No PT packages sold this month" body="This coach's cut of any PT package sold with them this month shows up here." />
      ) : (
        packages.map((pkg) => <PackageRow key={pkg.id} pkg={pkg} />)
      )}

      <RecordPaymentSheet open={paying} onClose={() => setPaying(false)} row={row} month={month} />
    </div>
  );
}
