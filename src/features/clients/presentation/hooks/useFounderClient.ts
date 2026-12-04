import { useAsync } from "../../../../shared/api/useAsync";
import { clientsRepository } from "../../data/clientsRepository";

/** One client for the founder's profile: the roster entry plus the staff feed their visits and purchases come from. */
export function useFounderClient(id: string) {
  const { data } = useAsync(async () => {
    const [clients, activity, month] = await Promise.all([clientsRepository.list(), clientsRepository.activity(), clientsRepository.coachesThisMonth()]);
    return { client: clients.clients.find((c) => c.id === id) ?? null, activity: activity.activity, coaches: month.rows.map((r) => ({ id: r.coachId, name: r.name })) };
  }, [id]);
  return data ? { ...data, currentMonth: clientsRepository.currentMonth } : data;
}
