# Edge deploy: `paidTotal` on the staff client list

Project `aylhnxniqrihpvrllpgz` ("Bizqwik - Final", the app's default backend; dev and production share it).

Live before this deploy (rollback target = redeploy `main` at e2e0abd, which matches it):

| function | version | ezbr_sha256 |
|---|---|---|
| clients-list | 6 | 7e0e67f463dfb1f57e760d277e474995613acd2b76be362feb78215abfd83bf2 |
| make-server-980e1cbf | 84 | 80c789ca89cd3164ebce86a4ef232f6595a6aca66a489cf572efabcf8889ac71 |

Change: `paidByClient()` in `_shared/clientsCore.ts`; `loadClients()` and the fallback `GET /clients` add `paidTotal`.
Additive and read-only: no migration, no data change.
