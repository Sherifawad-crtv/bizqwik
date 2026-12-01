import { EmptyState } from "../../../design-system/components/EmptyState";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { splitSessions } from "../domain/sessions";
import { cancelSession, useSessions } from "./hooks/useSessions";
import { useSetHeader } from "../../../shared/screen/header";
import { egp } from "../../../shared/format";
import type { GymClass } from "../../../shared/types";
import { InlineSpinner } from "../../../design-system/components/Spinner";
import { Button } from "../../../design-system/components/Button";
import { Icon } from "../../../design-system/components/Icon";
import { Card } from "../../../design-system/components/Card";
import { listRowClass } from "../../../design-system/components/ListRow";
import { RowMenu } from "../../../design-system/components/RowMenu";
import { ConfirmSheet } from "../../../design-system/components/ConfirmSheet";
import { ClassRosterSheet } from "../../../shared/classes/ClassRosterSheet";
import { whenLabel } from "../../../shared/classes/classTime";
import { SeriesSheet } from "../../../shared/classes/SeriesSheet";
import { useNow } from "../../../shared/hooks/useNow";
import { type FormState, emptyForm, formOf } from "../../../shared/classes/classForm";
import { ClassSheet } from "../../../shared/classes/ClassSheet";
import { useBackAction } from "../../../shared/screen/floatingActions";
import { useIsMobile } from "../../../design-system/hooks/useIsMobile";
import "./ClassesManage.css";

export function ClassesManage() {
  const navigate = useNavigate();
  const classes = useSessions();
  const [form, setForm] = useState<FormState | null>(null);
  const [newClass, setNewClass] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState<GymClass | null>(null);
  const [roster, setRoster] = useState<GymClass | null>(null);
  const [showPast, setShowPast] = useState(false);
  useSetHeader({ kicker: "CATALOG", title: "Sessions" }, []);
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
        <Icon name="chevron-left" size={16} /> Catalog
      </button>
      )}

      <div className="bq-flex bq-items-center bq-gap-3 bq-mb-4">
        <div className="bq-grow">
          <div className="bq-classes-manage-heading">Sessions</div>
          <div className="bq-classes-manage-intro">
            Upcoming sessions from your classes. Tap one to see who is booked; the ⋯ edits or cancels it.
          </div>
        </div>
        <Button className="bq-flex-none" variant="secondary" onClick={() => setForm(emptyForm())}>
          <Icon name="plus" size={18} /> One-off
        </Button>
      </div>

      {classes.loading && <InlineSpinner />}
      {classes.error && (
        <div  className="bq-error bq-rise">{classes.error}</div>
      )}

      {!classes.loading && list.length === 0 && (
        <EmptyState icon="calendar" title="No sessions yet" body="Sessions come from your recurring classes. Add a class and its upcoming sessions appear here." action={{ label: "+ New class", onClick: () => setNewClass(true) }} />
      )}

      {scheduled.length > 0 && <SessionList sessions={scheduled} onEdit={(c) => setForm(formOf(c))} onRoster={setRoster} onCancel={setConfirmCancel} />}

      {past.length > 0 && (
        <div className="bq-classes-manage-group">
          <Button variant="quiet" size="md" onClick={() => setShowPast((v) => !v)} aria-expanded={showPast}>
            {showPast ? "Hide" : "Show"} the last 2 weeks ({past.length})
          </Button>
          {showPast && <SessionList sessions={past} onRoster={setRoster} />}
        </div>
      )}

      {cancelled.length > 0 && (
        <div className="bq-classes-manage-group">
          <div className="bq-label">CANCELLED · {cancelled.length}</div>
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
        kicker="MEMBER APP"
        title={`Cancel ${confirmCancel?.title ?? "class"}?`}
        sub="Members who paid from their wallet are refunded to wallet, and class-bundle credits are returned automatically. This can't be undone."
        confirmLabel="Cancel class"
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

/** Sessions as rows, not cards: the whole row opens the roster; edit and cancel live in the "⋯" menu. */
function SessionList({ sessions, onEdit, onRoster, onCancel }: { sessions: GymClass[]; onEdit?: (c: GymClass) => void; onRoster?: (c: GymClass) => void; onCancel?: (c: GymClass) => void }) {
  return (
    <Card pad="none" className="bq-overflow-hidden">
      {sessions.map((c, i) => {
        const cancelled = c.status === "cancelled";
        const items = [
          ...(onEdit ? [{ label: "Edit this session", icon: "pencil" as const, onClick: () => onEdit(c) }] : []),
          ...(onRoster ? [{ label: "View roster", icon: "clients" as const, onClick: () => onRoster(c) }] : []),
          ...(onCancel ? [{ label: "Cancel this session", icon: "close" as const, danger: true, onClick: () => onCancel(c) }] : []),
        ];
        return (
          <div key={c.id} className={listRowClass(i < sessions.length - 1, "regular", "bq-classes-manage-row")} data-cancelled={cancelled || undefined}>
            <button type="button" className="bq-plain bq-grow bq-classes-manage-row-main" disabled={!onRoster} onClick={() => onRoster?.(c)}>
              <span className="bq-classes-manage-row-title">{c.title}</span>
              <span className="bq-note">{whenLabel(c.startsAt)}</span>
              {!cancelled && (c.bookedCount ?? 0) > 0 && (
                <span className="bq-note">
                  {c.bookedCount} booked · {c.planSeats ?? 0} on a plan · {c.dropInSeats ?? 0} drop-in
                </span>
              )}
            </button>
            <span className="bq-classes-manage-row-price">
              <span className="tabular bq-classes-manage-row-amount">{c.price > 0 ? egp(c.price) : "Free"}</span>
              <span className="bq-label">DROP-IN</span>
            </span>
            {items.length > 0 && <RowMenu label={`${c.title} actions`} items={items} />}
          </div>
        );
      })}
    </Card>
  );
}
