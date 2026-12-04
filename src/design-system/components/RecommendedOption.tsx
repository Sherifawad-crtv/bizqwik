import type { ReactNode } from "react";
import { Button } from "./Button";

/** The one thing we recommend: a white card with a small violet tag ("Same as last time"), a title, a detail line and a
 * full-width primary button that states what it will do and the price ("Renew · 600 EGP"). Everything else is a quiet OptionList under it. */
export function RecommendedOption({ tag, title, detail, price, cta, ctaSub, onSelect, loading, disabled }: { tag?: string; title: string; detail?: ReactNode; price?: ReactNode; cta: string; ctaSub?: ReactNode; onSelect: () => void; loading?: boolean; disabled?: boolean }) {
  return (
    <div className="bq-recommended-option">
      <div className="bq-recommended-option-top">
        <div className="bq-recommended-option-text">
          {tag && <span className="bq-recommended-option-tag">{tag}</span>}
          <div className="bq-recommended-option-title">{title}</div>
          {detail && <div className="bq-recommended-option-detail">{detail}</div>}
        </div>
        {price != null && <div className="bq-recommended-option-price">{price}</div>}
      </div>
      <Button fullWidth sub={ctaSub} onClick={onSelect} loading={loading} disabled={disabled}>
        {cta}
      </Button>
    </div>
  );
}
