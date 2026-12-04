// The staff client list: every client with their latest PT package, latest
// membership, active group plan and (for coaches/heads) medical conditions.
// Batched: a fixed handful of queries no matter how many clients there are,
// instead of 2–3 queries per client. Output is identical to the original
// /clients endpoint in make-server-980e1cbf.

import { toClient, toGroupPlan, toMembershipInstance, toPackageInstance } from "./mappers.ts";

const PAGE = 1000; // PostgREST returns at most 1000 rows per request

// Reads every row of a query, a page at a time, so nothing is silently cut off.
async function fetchAll(build: () => any): Promise<any[]> {
  const out: any[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await build().range(from, from + PAGE - 1);
    if (error) throw error;
    out.push(...(data ?? []));
    if (!data || data.length < PAGE) return out;
  }
}

const todayIso = () => new Date().toISOString().slice(0, 10);

// Same lazy expiry as the main backend: an active package/membership past its
// end date is flipped to expired the moment it's read, and that sticks.
async function materialize(admin: any, table: string, row: any) {
  if (row.status === "active" && todayIso() > String(row.expires_at).slice(0, 10)) {
    const { data, error } = await admin.from(table).update({ status: "expired" }).eq("id", row.id).select().single();
    if (error) throw error;
    return data;
  }
  return row;
}

async function sweepOrgGroupPlans(admin: any, orgId: string) {
  const nowIso = new Date().toISOString();
  await Promise.all([
    admin.from("group_plans").update({ status: "finished" }).eq("org_id", orgId).eq("status", "active").lte("expires_at", nowIso),
    admin.from("group_plans").update({ status: "finished" }).eq("org_id", orgId).eq("status", "active").eq("kind", "bundle").lte("credits_remaining", 0),
  ]);
}

// Newest row per client from a list already ordered newest first.
function latestPerClient(rows: any[]): Map<string, any> {
  const m = new Map<string, any>();
  for (const r of rows) if (!m.has(r.client_id)) m.set(r.client_id, r);
  return m;
}

// What each client has actually paid us: every group plan, PT package, drop-in and paid drop-in booking sold
// to them, minus refunds (desk refunds and refunds to the wallet). The same arithmetic as `refundableFor` in
// make-server-980e1cbf/context.ts (its `paid − refunded`), done for the whole org in a fixed number of queries.
// Wallet credit from compensation or points isn't money they paid, so it counts neither way.
export async function paidByClient(admin: any, orgId: string): Promise<Map<string, number>> {
  const [plans, pkgs, drops, seats, wallet, desk] = await Promise.all([
    fetchAll(() => admin.from("group_plans").select("client_id, price_at_sale").eq("org_id", orgId).order("id")),
    fetchAll(() => admin.from("package_instances").select("client_id, price_at_sale").eq("org_id", orgId).order("id")),
    fetchAll(() => admin.from("drop_ins").select("client_id, price").eq("org_id", orgId).order("id")),
    fetchAll(() => admin.from("class_bookings").select("client_id, price_egp").eq("org_id", orgId).eq("coverage", "drop_in").is("drop_in_id", null).in("pay_status", ["paid", "refunded"]).order("id")),
    fetchAll(() => admin.from("wallet_transactions").select("client_id, amount").eq("org_id", orgId).eq("type", "credit").eq("category", "refund").order("id")),
    fetchAll(() => admin.from("activity_log").select("subject_client_id, amount").eq("org_id", orgId).eq("type", "refund_desk").order("id")),
  ]);
  const out = new Map<string, number>();
  const add = (id: string | null, n: unknown) => { if (id) out.set(id, (out.get(id) ?? 0) + Number(n ?? 0)); };
  for (const r of plans) add(r.client_id, r.price_at_sale);
  for (const r of pkgs) add(r.client_id, r.price_at_sale);
  for (const r of drops) add(r.client_id, r.price);
  for (const r of seats) add(r.client_id, r.price_egp);
  for (const r of wallet) add(r.client_id, -Number(r.amount ?? 0));
  for (const r of desk) add(r.subject_client_id, -Number(r.amount ?? 0));
  for (const [id, v] of out) out.set(id, Math.max(0, Math.round(v * 100) / 100));
  return out;
}

export async function loadClients(admin: any, me: { id: string; org_id: string; role: string }) {
  const fullRoster = me.role === "dept_head" || me.role === "front_desk";
  const canSeeConditions = me.role !== "front_desk";
  const org = me.org_id;

  const clients = await fetchAll(() => {
    let q = admin.from("clients").select("*").eq("org_id", org);
    if (!fullRoster) q = q.eq("assigned_coach_id", me.id);
    return q.order("name").order("id");
  });
  if (clients.length === 0) return [];
  await sweepOrgGroupPlans(admin, org);

  const mine = new Set(clients.map((c: any) => c.id));
  // Plans that ended in the last 90 days, so "who needs to renew" can be answered.
  const recentCutoff = new Date(Date.now() - 90 * 86400000).toISOString();
  const [pkgRows, memRows, planRows, endedRows, noteRows, paid] = await Promise.all([
    fetchAll(() => admin.from("package_instances").select("*").eq("org_id", org).order("purchased_at", { ascending: false }).order("id")),
    fetchAll(() => admin.from("membership_instances").select("*").eq("org_id", org).order("starts_at", { ascending: false }).order("id")),
    fetchAll(() => admin.from("group_plans").select("*").eq("org_id", org).eq("status", "active").order("id")),
    fetchAll(() => admin.from("group_plans").select("*").eq("org_id", org).eq("status", "finished").gte("expires_at", recentCutoff).order("expires_at", { ascending: false }).order("id")),
    canSeeConditions ? fetchAll(() => admin.from("client_notes").select("client_id, conditions").eq("org_id", org).order("client_id")) : Promise.resolve([]),
    paidByClient(admin, org),
  ]);

  const latestPkg = latestPerClient(pkgRows.filter((r) => mine.has(r.client_id)));
  const latestMem = latestPerClient(memRows.filter((r) => mine.has(r.client_id)));
  const planByClient = new Map(planRows.map((p: any) => [p.client_id, p]));
  const endedByClient = new Map<string, any>();
  for (const p of endedRows) if (!endedByClient.has(p.client_id)) endedByClient.set(p.client_id, p);
  const notes = new Map(noteRows.filter((n: any) => mine.has(n.client_id)).map((n: any) => [n.client_id, n.conditions ?? null]));

  return await Promise.all(
    clients.map(async (cl: any) => {
      const pRow = latestPkg.get(cl.id);
      const mRow = latestMem.get(cl.id);
      const [pkg, membership] = await Promise.all([
        pRow ? materialize(admin, "package_instances", pRow) : null,
        mRow ? materialize(admin, "membership_instances", mRow) : null,
      ]);
      const plan = planByClient.get(cl.id);
      return {
        ...toClient(cl, canSeeConditions ? (notes.get(cl.id) ?? null) : null, pkg ? toPackageInstance(pkg) : null, membership ? toMembershipInstance(membership) : null),
        groupPlan: plan ? toGroupPlan(plan) : null,
        lastGroupPlan: !plan && endedByClient.has(cl.id) ? toGroupPlan(endedByClient.get(cl.id)) : null,
        paidTotal: paid.get(cl.id) ?? 0,
      };
    }),
  );
}
