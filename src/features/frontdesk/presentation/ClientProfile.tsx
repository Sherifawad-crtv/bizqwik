import { useNavigate, useParams } from "react-router-dom";
import { EmptyState } from "../../../design-system/components/EmptyState";
import { Spinner } from "../../../design-system/components/Spinner";
import { useIsMobile } from "../../../design-system/hooks/useIsMobile";
import { useSetHeader } from "../../../shared/screen/header";
import { useT } from "../../../shared/i18n/t";
import { useDeskClients } from "./hooks/useDesk";
import { ClientProfileView } from "./ClientProfileView";

/** /members/:id: a client's whole profile. On a phone it's a pushed screen (back chevron, a bar that condenses on scroll);
 * on a desktop it's the same profile as the side panel, as a page. */
export function ClientProfile() {
  const t = useT();
  const { id } = useParams();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const { data } = useDeskClients();
  const client = data?.clients.find((c) => c.id === id) ?? null;
  useSetHeader({ kicker: t("Client profile").toUpperCase(), title: client?.name ?? t("Client profile") }, [client?.name]);
  const back = () => navigate("/members");

  if (!data) return <Spinner />;
  if (!client) return <EmptyState icon="clients" title={t("Client not found")} action={{ label: t("Clients"), onClick: back }} />;
  return <ClientProfileView client={client} variant={isMobile ? "phone" : "page"} onBack={back} />;
}
