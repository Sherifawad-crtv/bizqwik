import { useAsync } from "../../../../shared/api/useAsync";
import { catalogRepository as repo } from "../../data/catalogRepository";

/** What the founder's cards need besides the lists: each class's upcoming sessions and who holds what. */
export function useCatalogFacts() {
  const { data } = useAsync(async () => {
    const [classes, clients] = await Promise.all([repo.classes(), repo.clients()]);
    return { sessions: classes.classes, clients: clients.clients };
  }, []);
  return data ?? null;
}
