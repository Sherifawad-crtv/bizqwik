import { EmptyState } from "../../../design-system/components/EmptyState";
import { RowMenu } from "../../../design-system/components/RowMenu";
import { useState } from "react";
import { useLatch } from "../../../shared/hooks/useLatch";
import type { Invite } from "../domain/types";
import { ROLE_LABELS } from "../../../shared/types";
import { Button } from "../../../design-system/components/Button";
import { ConfirmSheet } from "../../../design-system/components/ConfirmSheet";
import { Spinner } from "../../../design-system/components/Spinner";
import { MotionList } from "../../../design-system/components/MotionList";
import { InviteSheet } from "../../../shared/components/InviteFlow";
import { tierName } from "../domain/team";
import { cancelInvite, useInvites, useTiers } from "./hooks/useTeam";
import "./Invites.css";


export function InvitesPanel() {
  const invites = useInvites();
  const tierList = useTiers();
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState<Invite | null>(null);
  const shownDeleting = useLatch(deleting);

  if (!invites) return <Spinner />;
  const tiers = tierList ?? [];

  return (
    <div>
      <div className="bq-flex bq-items-center bq-gap-2 bq-mb-4">
        <span className="bq-h2">Pending invites</span>
        <span className="bq-meta">{invites.length}</span>
        <Button className="bq-manage-invites-add-btn" size="md" onClick={() => setOpen(true)}>
          + Invite
        </Button>
      </div>

      <div className="bq-panel">
        <MotionList>
{invites.map((inv, i) => (
          <div key={inv.email} className={`bq-listrow ${!(i === invites.length - 1) ? "bq-listrow--divider" : ""}`}>
            <div className="bq-grow">
              <div className="bq-manage-invites-email">{inv.email}</div>
              <div className="bq-note">
                {ROLE_LABELS[inv.role].toUpperCase()}
                {inv.tierId ? ` · ${tierName(tiers, inv.tierId)}` : ""}
              </div>
            </div>
            <RowMenu label={`${inv.email} actions`} items={[{ label: "Cancel invite", icon: "trash", danger: true, onClick: () => setDeleting(inv) }]} />
          </div>
        ))}
</MotionList>
        {invites.length === 0 && (
          <EmptyState compact icon="envelope" title="No pending invites" body="Invite coaches, head coaches, the front desk or an accountant by email. They sign up with that email and appear in People." action={{ label: "+ Invite someone", onClick: () => setOpen(true) }} />
        )}
      </div>

      <InviteSheet open={open} tiers={tiers} onClose={() => setOpen(false)} />
      {shownDeleting && (
        <ConfirmSheet
          open={!!deleting}
          onClose={() => setDeleting(null)}
          kicker="CANCEL INVITE"
          title={`Cancel invite for ${shownDeleting.email}?`}
          confirmLabel="Cancel invite"
          danger
          onConfirm={async () => {
            await cancelInvite(shownDeleting.email);
          }}
        />
      )}
    </div>
  );
}
