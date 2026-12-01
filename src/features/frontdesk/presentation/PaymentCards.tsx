import { cx } from "../../../design-system/cx";
import { Icon } from "../../../design-system/components/Icon";
import { useAuth } from "../../../shared/session/auth";
import { isSoloOwner } from "../../../shared/screen/nav";
import type { PayMethod } from "../../../shared/types";
import "./PaymentCards.css";

const OPTIONS: { value: PayMethod; label: string; icon: "cash" | "card" | "wallet"; note: string }[] = [
  { value: "cash", label: "Cash", icon: "cash", note: "Paid in cash" },
  { value: "card", label: "Card", icon: "card", note: "Paid by card" },
  { value: "instapay", label: "InstaPay", icon: "wallet", note: "Bank transfer" },
  { value: "wallet", label: "Wallet", icon: "wallet", note: "From their balance" },
];

/** How a desk sale is paid: cash, card, InstaPay (and Wallet, for a member who has one) as tiles.
 * `size="compact"` for inside a sheet next to the amount; the default is the big tiles of a step on its own. */
export function PaymentCards({ value, onChange, wallet = false, size = "regular", label }: { value: PayMethod; onChange: (v: PayMethod) => void; wallet?: boolean; size?: "regular" | "compact"; label?: string }) {
  const { profile, orgMode } = useAuth();
  // A solo business has no card machine: cash or InstaPay only.
  const solo = !!profile && isSoloOwner(profile.role, orgMode);
  const options = OPTIONS.filter((o) => (solo ? o.value === "cash" || o.value === "instapay" : o.value !== "wallet" || wallet));
  return (
    <div className="bq-payment-cards-field">
      {label && <div className="bq-payment-cards-label">{label}</div>}
      <div className={cx("bq-payment-cards", size === "compact" && "bq-payment-cards--compact")} role="radiogroup" aria-label="Payment" data-count={options.length}>
      {options.map((o) => {
        const on = value === o.value;
        return (
          <button key={o.value} type="button" role="radio" aria-checked={on} className="bq-payment-cards-tile" onClick={() => onChange(o.value)}>
            <Icon name={o.icon} size={size === "compact" ? 24 : 40} solid={on} />
            <span>
              <span className="bq-payment-cards-title">{o.label}</span>
              {size === "regular" && <span className="bq-payment-cards-meta">{o.note}</span>}
            </span>
          </button>
        );
      })}
      </div>
    </div>
  );
}
