import { useAuth } from "../../../shared/session/auth";
import { useSetHeader } from "../../../shared/screen/header";
import { Spinner } from "../../../design-system/components/Spinner";
import { useT } from "../../../shared/i18n/i18n";
import { useClients } from "./hooks/useClients";
import { ClientList } from "./List";
import { FounderClients } from "./FounderClients";

export function Clients() {
  const { t } = useT();
  const { profile } = useAuth();
  const { isManager, loading, clients, coachName } = useClients(profile);

  useSetHeader({ kicker: isManager ? t("clients.kicker") : "PRIVATE TRAINING", title: isManager ? t("clients.title") : "Clients" }, [isManager, t]);

  if (!profile) return null;
  if (loading) return <Spinner />;

  if (isManager) return <FounderClients clients={clients} coachName={coachName} />;

  return (
    <ClientList
      clients={clients}
      role={profile.role}
      myId={profile.id}
      coachName={coachName}
      showAssignedCoach={isManager}
      canManage={isManager}
    />
  );
}
