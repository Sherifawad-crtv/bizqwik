# Data consistency fixes (branch `fix/data-bugs`)

## Definitions (one each, used by every screen)

- **Revenue** = sales − refunds ("net of refunds").
- **Coach payouts** = coach pay that has been **settled** (what the P&L books). Pay that is earned but not yet settled
  is shown beside it as "N not yet settled" on Overview, and as the "may be understated" note on Accounting.
- **Expenses** = settled coach payouts + other expenses (rent, utilities, …).
- **Profit** = revenue − expenses. Overview reads these from the same `accounting/pnl` response Accounting uses
  (`applyPnl` in `src/shared/domain/refunds.ts`), so the two cannot disagree for a month.
- **A client's plans**: `clientPlans()` in `src/shared/domain/clientPlans.ts` is the only place that decides what a client
  holds (one group plan + one PT package). Status comes from the end date / sessions left, never from the stored
  `status` alone. Dates for plans ending in another year show the year.
- **Roster "Paid"** = what the client actually paid: group plans + PT packages + drop-ins − refunds (same arithmetic as
  `refundableFor`). Needs the edge-function change below; until it is deployed the column reads "PLAN PRICE".

## Needs the owner's go-ahead before it is applied

Edge functions changed in this branch (not deployed; deploy only from a commit on `main`, after merging):

- `supabase/functions/_shared/clientsCore.ts`: new `paidByClient()`; `loadClients()` adds `paidTotal` to each client.
- `supabase/functions/make-server-980e1cbf/routes/desk.ts`: `GET /clients` (the fallback list) adds `paidTotal`.
  Both are read-only, additive fields. No migration, no data change.
- Rollback: redeploy the previous `clients-list` and `make-server-980e1cbf` functions; the front end ignores a missing `paidTotal`.
