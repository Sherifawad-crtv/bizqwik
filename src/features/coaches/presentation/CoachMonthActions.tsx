import { useState } from "react";
import { Button } from "../../../design-system/components/Button";
import { useT } from "../../../shared/i18n/i18n";
import type { Rollup } from "../../../shared/types";
import { useMonthActions } from "./hooks/useCoaches";
import { MarkPaidSheet, SettleSheet } from "./MonthSheets";
import "./CoachMonthActions.css";

/** What the founder can do with a coach's month: Settle it (primary) or add a session for them while it
 * is still being logged; Mark paid once it is settled. Both settle and mark paid ask first. */
export function CoachMonthActions({ row, month, onAdd }: { row: Rollup; month: string; onAdd?: () => void }) {
  const { t } = useT();
  const [confirm, setConfirm] = useState<"settle" | "pay" | null>(null);
  const actions = useMonthActions(row.coachId, month);
  return (
    <div className="bq-coaches-month-actions">
      {row.state === "logging" && row.count > 0 && (
        <Button size="lg" fullWidth onClick={() => setConfirm("settle")}>{t("team.sheet.settle")}</Button>
      )}
      {row.state === "logging" && onAdd && (
        <Button size="lg" fullWidth variant={row.count > 0 ? "secondary" : "primary"} onClick={onAdd}>{t("team.sheet.add")}</Button>
      )}
      {row.state === "settled" && (
        <>
          <Button size="lg" fullWidth onClick={() => setConfirm("pay")}>{t("team.sheet.markPaid")}</Button>
          {row.paidAmount === 0 && (
            <Button fullWidth variant="quiet" loading={actions.busy} onClick={actions.reopen}>{t("team.sheet.reopen")}</Button>
          )}
        </>
      )}
      {actions.error && <div className="bq-error">{actions.error}</div>}
      <SettleSheet open={confirm === "settle"} onClose={() => setConfirm(null)} row={row} month={month} />
      <MarkPaidSheet open={confirm === "pay"} onClose={() => setConfirm(null)} row={row} month={month} />
    </div>
  );
}
