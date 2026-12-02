import { cx } from "../../design-system/cx";
import { EmptyState } from "../../design-system/components/EmptyState";
import { useSticky } from "../../design-system/hooks/useSticky";
import { useIsMobile } from "../../design-system/hooks/useIsMobile";
import { api } from "../api/backend";
import { useAsync } from "../api/useAsync";
import type { ActivityEntry } from "../types";
import { InlineSpinner } from "../../design-system/components/Spinner";
import { Chip } from "../../design-system/components/Chip";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../session/auth";
import { useNow } from "../hooks/useNow";
import { amountLabel, catOf, describe, timeLabel, type Cat } from "../domain/activityText";
import { ACTIVITY_SHOW_LABEL, filterActivity, type ActivityShow } from "../domain/activityFilter";
import { Segmented } from "../../design-system/components/Segmented";
import { Tag, type Tone } from "../../design-system/components/Tag";
import "./ActivityPanel.css";

const CAT_TONE: Record<Cat, { tone: Tone; label: string }> = {
  sale: { tone: "paid", label: "SALE" },
  refund: { tone: "danger", label: "REFUND" },
  wallet: { tone: "primary", label: "WALLET" },
  points: { tone: "settled", label: "POINTS" },
  class: { tone: "logging", label: "CLASS" },
  checkin: { tone: "neutral", label: "CHECK-IN" },
  other: { tone: "neutral", label: "EVENT" },
};

/** Member feed + full transaction log. Embedded in the dept_head's History
 * tab and in the front desk's Activity screen. */
export function ActivityPanel({ show = null, onClearShow }: { show?: ActivityShow | null; onClearShow?: () => void } = {}) {
  const [tab, setTab] = useSticky<"feed" | "logs">("activityTab", "feed", { valid: (v) => v === "feed" || v === "logs" });
  const { data, loading, error } = useAsync(() => api.activity(300), []);
  const now = useNow();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const entries = filterActivity(data?.activity ?? [], show, now);
  const isMobile = useIsMobile();

  return (
    <div className={isMobile ? undefined : "bq-activity-panel-page"}>
      <div className="bq-flex bq-items-center bq-gap-3 bq-mb-4">
        <Segmented
          value={tab}
          options={[
            { value: "feed", label: "Feed" },
            { value: "logs", label: "Logs" },
          ]}
          onChange={(v) => setTab(v as "feed" | "logs")}
        />
        <span className="bq-meta bq-rise">
          {tab === "feed" ? "Recent member activity" : "Every transaction and event"}
        </span>
      </div>

      {show && (
        <div className="bq-mb-4">
          <Chip on onClick={() => onClearShow?.()}>
            {ACTIVITY_SHOW_LABEL[show]} ✕
          </Chip>
        </div>
      )}

      {loading && <InlineSpinner />}
      {error && (
        <div  className="bq-error">{error}</div>
      )}
      {!loading && entries.length === 0 && (
        <EmptyState icon="history" title={show ? "Nothing matches that yet" : "Nothing has happened yet"} body={show ? "It will appear here as it happens." : "Sales, check-ins, bookings, refunds and wallet changes are listed here as they happen."} action={show || profile?.role !== "front_desk" ? undefined : { label: "Check someone in", onClick: () => navigate("/checkin") }} />
      )}

      {isMobile ? tab === "feed" ? <Feed entries={entries} /> : <Logs entries={entries} /> : <ActivityTable entries={entries} variant={tab} />}
    </div>
  );
}

/** The desktop view of both tabs: one row per event, one column per thing you
 * look up. The feed says what happened in words; the log shows the event's own name. */
/** `onPick`: rows open that entry (a detail sheet). */
export function ActivityTable({ entries, variant, onPick }: { entries: ActivityEntry[]; variant: "feed" | "logs"; onPick?: (e: ActivityEntry) => void }) {
  if (entries.length === 0) return null;
  const heads = variant === "feed" ? ["When", "Type", "What happened", "By", "Amount"] : ["When", "Event", "Member", "By", "Amount"];
  return (
    <div className="bq-panel">
      <table className="bq-activity-panel-table">
        <thead>
          <tr>
            {heads.map((h) => (
              <th key={h} scope="col" className={cx("bq-label", "bq-activity-panel-table-head", h === "Amount" && "bq-activity-panel-table-amount")}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {entries.map((e) => {
            const tone = CAT_TONE[catOf(e.type)];
            const amt = amountLabel(e);
            return (
              <tr key={e.id} className="bq-activity-panel-table-row" data-pick={onPick ? "" : undefined} onClick={onPick ? () => onPick(e) : undefined}>
                <td className={cx("bq-activity-panel-table-cell", "bq-activity-panel-table-when")}>{timeLabel(e.at)}</td>
                <td className="bq-activity-panel-table-cell">{variant === "feed" ? <Tag tone={tone.tone}>{tone.label}</Tag> : <span className="bq-activity-panel-table-event">{e.type}</span>}</td>
                <td className={cx("bq-activity-panel-table-cell", "bq-activity-panel-table-what")}>{variant === "feed" ? describe(e) : (e.clientName ?? "—")}</td>
                <td className={cx("bq-activity-panel-table-cell", "bq-activity-panel-table-by")}>{e.actorName ?? "—"}</td>
                <td className={cx("bq-activity-panel-table-cell", "bq-activity-panel-table-amount", amt && `bq-tone-${tone.tone}`)}>{amt ?? ""}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** `onPick`: rows open that entry (a detail sheet); without it they are plain. */
export function Feed({ entries, onPick }: { entries: ActivityEntry[]; onPick?: (e: ActivityEntry) => void }) {
  if (entries.length === 0) return null;
  return (
    <div className="bq-flex bq-col bq-gap-2">
      {entries.map((e) => {
        const tone = CAT_TONE[catOf(e.type)];
        const amt = amountLabel(e);
        const body = (
          <>
            <Tag className="bq-activity-panel-feed-body" tone={tone.tone}>{tone.label}</Tag>
            <span className="bq-grow">
              <span className="bq-activity-panel-feed-description">{describe(e)}</span>
              <span className="bq-activity-panel-feed-meta">{timeLabel(e.at)}{e.actorName ? ` · by ${e.actorName}` : ""}</span>
            </span>
            {amt && <span className={cx(`tabular bq-tone-${tone.tone}`, "bq-activity-panel-feed-title")}>{amt}</span>}
          </>
        );
        return onPick ? (
          <button key={e.id} type="button" className="bq-plain bq-scale bq-card bq-activity-panel-feed-entry bq-activity-panel-feed-entry--pick" onClick={() => onPick(e)}>
            {body}
          </button>
        ) : (
          <div key={e.id} className="bq-card bq-activity-panel-feed-entry">{body}</div>
        );
      })}
    </div>
  );
}

function Logs({ entries }: { entries: ActivityEntry[] }) {
  if (entries.length === 0) return null;
  return (
    <div className="bq-panel">
      {entries.map((e, i) => {
        const amt = amountLabel(e);
        return (
          <div className="bq-activity-panel-logs-entry" key={e.id} style={{ borderBottom: i === entries.length - 1 ? "none" : "var(--border-divider)" }}>
            <span className="bq-activity-panel-logs-time">{timeLabel(e.at)}</span>
            <span className="bq-activity-panel-logs-label">{e.type}</span>
            <span className="bq-activity-panel-logs-client">{e.clientName ?? "—"}{e.actorName ? ` · by ${e.actorName}` : ""}</span>
            <span className="tabular bq-activity-panel-logs-amount">{amt ?? ""}</span>
          </div>
        );
      })}
    </div>
  );
}

// ---- the accountant's view: only the money ----------------------------------
