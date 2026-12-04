import { ConfirmSheet } from "../../../design-system/components/ConfirmSheet";
import { monthLabel } from "../../../shared/format";
import { useT } from "../../../shared/i18n/i18n";
import type { Rollup } from "../../../shared/types";
import { recapNumbers } from "../domain/team";
import { monthCalls } from "./hooks/useCoaches";

interface SheetProps {
  open: boolean;
  onClose: () => void;
  row: Rollup;
  month: string;
}

/** Settling closes a coach's month: this sheet says so and recaps the month before it does. */
export function SettleSheet({ open, onClose, row, month }: SheetProps) {
  const { t, egp } = useT();
  const n = recapNumbers(row);
  return (
    <ConfirmSheet
      open={open}
      onClose={onClose}
      kicker={t("team.settle.kicker")}
      title={t("team.settle.title", { month: monthLabel(month), name: row.name })}
      sub={t("team.settle.sub")}
      recap={[
        { label: t("team.recap.coach"), value: row.name },
        { label: t("team.recap.month"), value: monthLabel(month) },
        { label: t("team.recap.sessions"), value: t("common.sessions", { count: n.sessions }) },
        { label: t("team.recap.group"), value: egp(n.group) },
        { label: t("team.recap.private"), value: egp(n.private) },
        { label: t("team.recap.total"), value: egp(n.total) },
      ]}
      confirmLabel={t("team.settle.confirm")}
      cancelLabel={t("common.cancel")}
      onConfirm={() => monthCalls.settle(row.coachId, month)}
    />
  );
}

/** Mark paid always asks first: it pays what is left of the month and writes it into Accounting and History. */
export function MarkPaidSheet({ open, onClose, row, month }: SheetProps) {
  const { t, egp } = useT();
  const n = recapNumbers(row);
  return (
    <ConfirmSheet
      open={open}
      onClose={onClose}
      kicker={t("team.pay.kicker")}
      title={t("team.pay.title", { month: monthLabel(month), name: row.name })}
      sub={t("team.pay.sub")}
      recap={[
        { label: t("team.recap.coach"), value: row.name },
        { label: t("team.recap.month"), value: monthLabel(month) },
        { label: t("team.recap.total"), value: egp(n.total) },
        { label: t("team.recap.amount"), value: egp(n.left) },
      ]}
      confirmLabel={t("team.pay.confirm")}
      cancelLabel={t("common.cancel")}
      onConfirm={() => monthCalls.markPaid(row.coachId, month)}
    />
  );
}
