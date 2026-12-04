import { useEffect, useRef, useState } from "react";
import { numberLocale } from "../format";
import "./ColumnChart.css";

export interface ColumnSeries {
  key: string;
  label: string;
  /** primary = the brand colour, neutral = grey. */
  tone: "primary" | "neutral";
}

export interface ColumnDatum {
  key: string;
  /** Under the columns (a month). */
  label: string;
  /** One value per series, in the same order as `series`. */
  values: number[];
  /** What hovering or tapping the group says ("Sep · Revenue 12,000 · Payouts 3,000"). */
  title: string;
}

/** The compact form of a figure for the axis and the latest value: 1.2K, 12K. */
export const shortFigure = (v: number) => new Intl.NumberFormat(numberLocale(), { notation: "compact", maximumFractionDigits: 1 }).format(v);

function niceMax(v: number): number {
  if (v <= 0) return 1;
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / pow;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 4 ? 4 : n <= 5 ? 5 : n <= 8 ? 8 : 10) * pow;
}

/** Month-by-month columns: grouped side by side, or stacked in one column. One axis in one unit, a legend,
 * hover or tap titles, and the latest group's values written on its columns. Columns are 16px wide on a
 * phone and 24px on a desktop, with a 4px rounded top; a long series scrolls sideways and opens on the
 * latest month. Charts always read left to right, in Arabic too. */
export function ColumnChart({ data, series, stacked = false, ariaLabel, unit }: { data: ColumnDatum[]; series: ColumnSeries[]; stacked?: boolean; ariaLabel: string; unit?: string }) {
  const [picked, setPicked] = useState<number | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth;
  }, [data.length]);

  const totals = data.map((d) => (stacked ? d.values.reduce((a, b) => a + b, 0) : Math.max(...d.values, 0)));
  const max = niceMax(Math.max(...totals, 0));
  const last = data.length - 1;
  const shown = data[picked ?? last];
  const pct = (v: number) => `${Math.max(0, (v / max) * 100)}%`;
  const ticks = [max, max / 2, 0];

  return (
    <div className="bq-column-chart" role="img" aria-label={ariaLabel}>
      <div className="bq-column-chart-body">
        <div className="bq-column-chart-axis" aria-hidden>
          {ticks.map((t) => (
            <span key={t} className="tabular">{t === 0 ? "0" : shortFigure(t)}</span>
          ))}
          {unit && <span className="bq-column-chart-unit">{unit}</span>}
        </div>
        <div className="bq-column-chart-scroll" ref={scroller}>
          <div className="bq-column-chart-plot">
            <span className="bq-column-chart-grid" data-at="top" aria-hidden />
            <span className="bq-column-chart-grid" data-at="middle" aria-hidden />
            <span className="bq-column-chart-grid" data-at="bottom" aria-hidden />
            {data.map((d, i) => (
              <button
                key={d.key}
                type="button"
                className="bq-plain bq-column-chart-group"
                title={d.title}
                aria-label={d.title}
                aria-pressed={picked === i}
                onMouseEnter={() => setPicked(i)}
                onMouseLeave={() => setPicked(null)}
                onClick={() => setPicked(picked === i ? null : i)}
              >
                <span className="bq-column-chart-columns" data-stacked={stacked || undefined}>
                  {d.values.map((v, j) => (
                    <span key={series[j].key} className="bq-column-chart-column" data-tone={series[j].tone} style={{ height: pct(v) }}>
                      {i === last && v > 0 && <span className="bq-column-chart-value tabular">{shortFigure(v)}</span>}
                    </span>
                  ))}
                </span>
                <span className="bq-column-chart-label">{d.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="bq-column-chart-foot">
        <div className="bq-column-chart-legend">
          {series.map((s) => (
            <span key={s.key} className="bq-column-chart-legend-item">
              <i className="bq-column-chart-swatch" data-tone={s.tone} />
              {s.label}
            </span>
          ))}
        </div>
        {shown && <span className="bq-column-chart-readout" aria-live="polite">{shown.title}</span>}
      </div>
    </div>
  );
}
