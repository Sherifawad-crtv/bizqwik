import { EmptyState } from "../../../design-system/components/EmptyState";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { splitSessions } from "../domain/sessions";
import { cancelSession, useSessions } from "./hooks/useSessions";
import { useSetHeader } from "../../../shared/screen/header";
import { fmt } from "../../../shared/format";
import { useT } from "../../../shared/i18n/i18n";
import { numberLocale } from "../../../design-system/format";
import { timeLabel } from "../../../shared/classes/classTime";
import type { GymClass } from "../../../shared/types";
import { InlineSpinner } from "../../../design-system/components/Spinner";
import { Button } from "../../../design-system/components/Button";
import { Icon } from "../../../design-system/components/Icon";
import { Card } from "../../../design-system/components/Card";
import { Sheet } from "../../../design-system/components/Sheet";
import { ConfirmSheet } from "../../../design-system/components/ConfirmSheet";
import { ClassRosterSheet } from "../../../shared/classes/ClassRosterSheet";
import { SeriesSheet } from "../../../shared/classes/SeriesSheet";
import { useNow } from "../../../shared/hooks/useNow";
import { type FormState, emptyForm, formOf } from "../../../shared/classes/classForm";
import { ClassSheet } from "../../../shared/classes/ClassSheet";
import { useBackAction } from "../../../shared/screen/floatingActions";
import { useIsMobile } from "../../../design-system/hooks/useIsMobile";
import "./ClassesManage.css";

export function ClassesManage() {
  const { t } = useT();
  const navigate = useNavigate();
  const classes = useSessions();
  const [form, setForm] = useState<FormState | null>(null);
  const [newClass, setNewClass] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState<GymClass | null>(null);
  const [roster, setRoster] = useState<GymClass | null>(null);
  const [showPast, setShowPast] = useState(false);
  useSetHeader({ kicker: t("sessions.kicker"), title: t("sessions.title") }, [t]);
  useBackAction(() => navigate("/catalog"));
  const isMobile = useIsMobile();
  const now = useNow();

  // Sessions come from the recurring classes (Catalog → Classes). This screen
  // is the day-to-day view: who's booked, rosters, and one-off changes.
  const list = classes.data?.classes ?? [];
  const { scheduled, past, cancelled } = splitSessions(list, now);

  return (
    <div>
      {!isMobile && (
      <button className="bq-classes-manage-back"
        onClick={() => navigate("/catalog")}
      >
        <Icon name="chevron-left" size={16} /> {t("sessions.kicker")}
      </button>
      )}

      <div className="bq-flex bq-items-center bq-gap-3 bq-mb-4">
        <div className="bq-grow">
          <div className="bq-classes-manage-heading">{t("sessions.title")}</div>
          <div className="bq-classes-manage-intro">{t("sessions.intro")}</div>
        </div>
        <Button className="bq-flex-none" variant="secondary" onClick={() => setForm(emptyForm())}>
          <Icon name="plus" size={18} /> {t("sessions.oneOff")}
        </Button>
      </div>

      {classes.loading && <InlineSpinner />}
      {classes.error && (
        <div  className="bq-error bq-rise">{classes.error}</div>
      )}

      {!classes.loading && list.length === 0 && (
        <EmptyState icon="calendar" title={t("sessions.empty")} body={t("sessions.empty.body")} action={{ label: t("catalog.add.class"), onClick: () => setNewClass(true) }} />
      )}

      {scheduled.length > 0 && <SessionList sessions={scheduled} onEdit={(c) => setForm(formOf(c))} onRoster={setRoster} onCancel={setConfirmCancel} />}

      {past.length > 0 && (
        <div className="bq-classes-manage-group">
          <Button variant="quiet" size="md" onClick={() => setShowPast((v) => !v)} aria-expanded={showPast}>
            {t(showPast ? "sessions.pastHide" : "sessions.past", { count: fmt(past.length) })}
          </Button>
          {showPast && <SessionList sessions={past} onRoster={setRoster} />}
        </div>
      )}

      {cancelled.length > 0 && (
        <div className="bq-classes-manage-group">
          <div className="bq-label">{t("sessions.cancelled")} · {fmt(cancelled.length)}</div>
          <SessionList sessions={cancelled} />
        </div>
      )}

      <ClassSheet
        form={form}
        onClose={() => setForm(null)}
        onSaved={() => {
          setForm(null);
          classes.refetch();
        }}
        onRequestCancel={(c) => {
          setForm(null);
          setConfirmCancel(c);
        }}
      />

      <SeriesSheet open={newClass} series={null} onClose={() => { setNewClass(false); classes.refetch(); }} />
      <ClassRosterSheet
        open={roster !== null}
        onClose={() => setRoster(null)}
        classId={roster?.id ?? null}
        title={roster?.title ?? "Class"}
      />

      <ConfirmSheet
        open={confirmCancel !== null}
        onClose={() => setConfirmCancel(null)}
        kicker={t("sessions.kicker")}
        title={t("sessions.cancelTitle", { name: confirmCancel?.title ?? "" })}
        sub={t("sessions.cancelSub")}
        confirmLabel={t("sessions.cancelConfirm")}
        cancelLabel={t("common.cancel")}
        danger
        onConfirm={async () => {
          if (confirmCancel) await cancelSession(confirmCancel.id);
          setConfirmCancel(null);
          classes.refetch();
        }}
      />
    </div>
  );
}

/** Sessions grouped by day, each a row in the day's card. The whole row opens its actions: see who's booked,
 * edit this session, cancel this session (each changes only this date). */
function SessionList({ sessions, onEdit, onRoster, onCancel }: { sessions: GymClass[]; onEdit?: (c: GymClass) => void; onRoster?: (c: GymClass) => void; onCancel?: (c: GymClass) => void }) {
  const { t, egp } = useT();
  const [open, setOpen] = useState<GymClass | null>(null);
  const days = [...new Set(sessions.map((c) => c.startsAt.slice(0, 10)))];
  const dayName = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(numberLocale(), { weekday: "long", day: "numeric", month: "short" });
  const clock = (iso: string) => {
    const d = new Date(iso);
    return timeLabel(`${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`);
  };
  const actions = open
    ? [
        ...(onRoster ? [{ label: t("sessions.booked"), icon: "clients" as const, run: () => onRoster(open) }] : []),
        ...(onEdit ? [{ label: t("sessions.edit"), icon: "pencil" as const, run: () => onEdit(open) }] : []),
        ...(onCancel ? [{ label: t("sessions.cancel"), icon: "close" as const, danger: true, run: () => onCancel(open) }] : []),
      ]
    : [];
  return (
    <div className="bq-classes-manage-days">
      {days.map((day) => (
        <section key={day}>
          <div className="bq-label bq-classes-manage-day">{dayName(day)}</div>
          <Card pad="none" clip>
            {sessions.filter((c) => c.startsAt.startsWith(day)).map((c) => {
              const cancelled = c.status === "cancelled";
              return (
                <button key={c.id} type="button" className="bq-plain bq-scale bq-classes-manage-row" data-cancelled={cancelled || undefined} disabled={!onRoster && !onEdit && !onCancel} onClick={() => setOpen(c)}>
                  <span className="bq-classes-manage-row-time tabular">{clock(c.startsAt)}</span>
                  <span className="bq-grow bq-min-w-0 bq-classes-manage-row-main">
                    <span className="bq-classes-manage-row-title">{c.title}</span>
                    {!cancelled && (c.bookedCount ?? 0) > 0 && <span className="bq-note">{t("sessions.bookedLine", { booked: fmt(c.bookedCount ?? 0), plan: fmt(c.planSeats ?? 0), drop: fmt(c.dropInSeats ?? 0) })}</span>}
                  </span>
                  <span className="bq-classes-manage-row-price">
                    <span className="tabular bq-classes-manage-row-amount">{c.price > 0 ? egp(c.price) : t("sessions.free")}</span>
                    <span className="bq-label">{t("sessions.dropIn")}</span>
                  </span>
                </button>
              );
            })}
          </Card>
        </section>
      ))}
      <Sheet open={open !== null && actions.length > 0} onClose={() => setOpen(null)}>
        {open && (
          <>
            <div className="bq-label">{dayName(open.startsAt.slice(0, 10))} · {clock(open.startsAt)}</div>
            <div className="bq-text-title-2">{open.title}</div>
            <div className="bq-classes-manage-actions">
              {actions.map((a) => (
                <button key={a.label} type="button" className="bq-plain bq-scale bq-classes-manage-action" data-danger={"danger" in a ? "" : undefined} onClick={() => { const run = a.run; setOpen(null); window.setTimeout(run, 260); }}>
                  <Icon name={a.icon} size={20} />
                  <span className="bq-grow">{a.label}</span>
                </button>
              ))}
            </div>
            <div className="bq-note">{t("sessions.changesOnly")}</div>
          </>
        )}
      </Sheet>
    </div>
  );
}
