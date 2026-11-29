/** The heading at the top of a sheet: the title, with an optional small kicker label over it. */
export function SheetHeading({ kicker, title }: { kicker?: string; title: string }) {
  return (
    <>
      {kicker && <div className="bq-label">{kicker}</div>}
      <div className="bq-title bq-rise">{title}</div>
    </>
  );
}
