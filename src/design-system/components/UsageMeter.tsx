/** One small segment per class or session: what is left, the one this visit uses, and what is already used.
 * total 10, left 4, using 1: 3 violet, 1 pale violet, 6 grey. */
export function UsageMeter({ total, left, using = 0, label }: { total: number; left: number; using?: 0 | 1; label?: string }) {
  const n = Math.max(0, Math.min(total, 60));
  const keep = Math.max(0, left - using);
  return (
    <div className="bq-usage-meter" role="img" aria-label={label ?? `${left} of ${total} left`}>
      {Array.from({ length: n }, (_, i) => (
        <i key={i} className="bq-usage-meter-segment" data-state={i < keep ? "left" : i < keep + using ? "using" : "used"} />
      ))}
    </div>
  );
}
