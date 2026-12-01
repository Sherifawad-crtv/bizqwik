import type { ReactNode } from "react";
import { fmt } from "../format";
import "./RevenueHero.css";

/** The one big "Revenue" number, the same on Overview, Money and the P&L: the figure, an optional change,
 * one line saying what it is (`definition`: "Net of refunds"), an optional detail line, and optional chips. */
export function RevenueHero({ value, delta, definition, detail, children }: { value: number; delta?: ReactNode; definition: string; detail?: ReactNode; children?: ReactNode }) {
  return (
    <div className="bq-card bq-revenue-hero" data-testid="revenue-hero">
      <div className="bq-revenue-hero-top">
        <span className="bq-label">REVENUE · EGP</span>
        <span className="bq-revenue-hero-delta">{delta}</span>
      </div>
      <div className="tabular bq-revenue-hero-value">{fmt(value)}</div>
      <div className="bq-revenue-hero-definition">{definition}</div>
      {detail && <div className="bq-revenue-hero-detail">{detail}</div>}
      {children && <div className="bq-revenue-hero-extra">{children}</div>}
    </div>
  );
}
