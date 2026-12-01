import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";


/** Change vs the previous equal period. `tone` says how to colour it: revenue
 * and profit going up is good, payouts going up is just information. */
export function Delta({ pct, tone, since }: { pct: number | null; tone: "good" | "neutral"; /** The period it compares with ("last month"): always said when the change is 100% or more. */ since?: string }) {
  if (pct === null) return null;
  const up = pct >= 0;
  const flat = Math.abs(pct) < 0.05;
  const color = tone === "neutral" || flat ? "var(--color-text-secondary-default)" : up ? "var(--color-text-status-paid-default)" : "var(--color-text-status-danger-default)";
  const bg = tone === "neutral" || flat ? "var(--color-bg-surface-secondary-default)" : up ? "var(--color-bg-fill-status-paid-default)" : "var(--color-bg-fill-status-danger-default)";
  return (
    <span className="tabular bq-kpi-tile-delta-label" style={{ background: bg, color }}>
      {flat ? "–" : up ? "▲" : "▼"} {Math.abs(pct) >= 100 ? Math.round(Math.abs(pct)) : (Math.round(Math.abs(pct) * 10) / 10).toString()}%{since && Math.abs(pct) >= 100 ? ` vs ${since}` : ""}
    </span>
  );
}

/** Stands where a Delta would, when there is too little history to compare with. */
export function FirstMonth() {
  return <span className="bq-kpi-tile-first-month">First month</span>;
}

export function KpiTile({ label, value, sub, icon, delta }: { label: string; value: ReactNode; sub?: string; icon: IconName; delta?: ReactNode }) {
  return (
    <div className="bq-card bq-card--sm bq-min-w-0">
      <div className="bq-flex bq-items-center bq-gap-2">
        <span className="bq-kpi-tile-icon">
          <Icon name={icon} size={16} />
        </span>
        <span className="bq-ml-auto">{delta}</span>
      </div>
      <div className="bq-kpi-tile-label">{label}</div>
      <div className="tabular bq-stat-md bq-kpi-tile-value">{value}</div>
      {sub && <div className="bq-kpi-tile-meta">{sub}</div>}
    </div>
  );
}
