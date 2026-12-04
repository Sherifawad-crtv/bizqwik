# Bizqwik backend changes for the Front Desk redesign (v2)

**For:** the agent implementing backend work in `Sherifawad-crtv/bizqwik`.
**From:** product design. Dec 4, 2026. Based on the `design` branch at commit `b8123a4` and the live "Bizqwik - Final" Supabase project (`aylhnxniqrihpvrllpgz`), checked read-only.
**Scope:** server only. Supabase migrations, edge functions (`supabase/functions/make-server-980e1cbf`, `clients-list`), contract tests, generated DB types, and the shared API client and types the front end calls (`src/shared/api/`, `src/shared/types/`). **No UI work.** The Front Desk screens are built separately from the design handover.

---

## 0. Rules you must follow (from the repo)

Read `CLAUDE.md`, `docs/architecture/backend-guidelines.md` and `docs/architecture/backend-gate-checklist.md` first. In short:

1. **Dev and production share one database.** Local and dev are linked to production.
2. **Schema changes only through migration files** in `supabase/migrations/`. They are tested on the local stack (GATE checklist), merged to `main`, and applied to production only with a **co-founder's explicit go-ahead**, after the live edge functions are backed up and rollback steps are written down. Apply only the new migration files, never the baseline.
3. **No direct SQL on production** (data edits, seeding, deletes) without the owner's permission for each statement.
4. **Edge functions deploy only from a commit on `main`**, never from a branch. Don't change Supabase/Vercel settings or secrets without confirmation.
5. Test saves only in the **Demo Fitness Club** org (`f75ae369-676d-426e-a120-61935f541968`).
6. Keep the **MONEY_RPC** path and the legacy JS path in parity (`supabase/tests/money/parity.sql`) for anything touching points, wallet or money.
7. Keep the API contract backward compatible: **add fields, don't rename or remove them** (expand/contract). Update `supabase/tests/contract/` and `routes.md` for every changed route.
8. Regenerate `src/shared/database.types.ts` with `supabase gen types` after the migration. Never edit it by hand.
9. Commits are authored as the owner, with **no AI attribution** of any kind (no Co-Authored-By, no Claude mentions) in commits, PRs or branch names.
10. Suggested flow: branch `backend/front-desk-v2` from `dev` → PR to `dev` (front end can integrate against it) → owner approval → merge to `main` → co-founder go-ahead → apply migration → deploy functions from `main`.

Time and dates: "today" and "this month" are always in the **org's time zone**. Use `dayBoundsUtc(orgId)` and add a `monthBoundsUtc(orgId)` next to it in `context.ts`.

---

## 1. Client details for the desk (no schema change)

**Why:** the redesigned client card, sheet and profile show member since, points, visits and today's check-in. The data exists but staff endpoints don't send it.

**Where:** `toClient()` in `supabase/functions/_shared/mappers.ts`, `clientsCore.ts`, `clients-list/index.ts`, `GET /clients`, `GET /front-desk/client-status/:id`.

**Add these fields to every client object the staff endpoints return** (new fields only):

```jsonc
{
  "memberSince": "2026-03-24T10:12:00Z",          // clients.created_at
  "points": { "balance": 21050, "valueEgp": 42 },  // points_balances.total_points; valueEgp = floor(balance / org points_redeem_per_egp); null if the org has points off (points_earn_per_egp null)
  "visits": {
    "thisMonth": 9,                                // count of check_ins in the current org-time-zone month
    "lastAt": "2026-12-04T15:39:00Z"               // most recent check_ins.checked_in_at, null if never
  },
  "lastCheckInToday": {                            // null if no check-in today (org time zone)
    "at": "2026-12-03T18:44:36Z",
    "byName": "Youssef Tarek"                      // staff name from activity_log check_in actor; null for self/QR
  }
}
```

**Performance:** the clients list serves the whole org. Compute these with batched queries (one grouped query for this month's check-ins per client, one for the latest check-in per client, one `points_balances` read, one org settings read), never one query per client. Before applying `bumpPointsBalance`-style expiry sweeps, read `points_balances` as is; staleness of expired lots is acceptable on the list.

**Acceptance:**
- In Demo Fitness Club, Ahmed Samy returns `lastCheckInToday` on the day he checked in, null on other days.
- `points.valueEgp` matches the member app's `pointsValueEgp` for the same client.
- The list response time doesn't regress meaningfully against the current list (measure before and after).

---

## 2. Per-client history endpoint (fixes a real bug)

**Bug today:** the Front Desk profile builds History, and the Paid / Bought / Sold-by details, by filtering the org-wide `GET /activity?limit=300` **by client name** (`eventsOf` in `src/features/frontdesk/domain/profile.ts`). Two clients with the same name get each other's history, and anything older than the org's latest 300 events disappears.

**Add:** `GET /clients/:id/activity?limit=50&before=<ISO timestamp>`
- Staff roles: `dept_head`, `front_desk`, `accountant` (same as `/activity`). Tenant check: the client must be in `me.org_id`.
- Filters `activity_log.subject_client_id = :id`, newest first, cursor paging by `created_at < before`, max limit 100.
- Same entry shape as `/activity`, plus `clientId`, plus class titles resolved for class events (as the front end does today in `classTitleMap`).
- Also return `lastSale`: the most recent `sale_plan` / `sale_package` / `sale_membership` for this client (`{ amount, at, byName, name }`), so the profile doesn't depend on paging.

**Also:** add `clientId` (the `subject_client_id`) to every entry of the existing `GET /activity`.

**Acceptance:** two clients with the same name have separate histories; a client with events older than the org's latest 300 still shows them via paging.

---

## 3. Points tied to their source, and points value for staff

**Why:** the feed folds "earned points" into the check-in or sale that earned them, and shows large point amounts with their money value ("+21,000 pts · 42 EGP").

Points themselves are **correct**: Demo Fitness Club is configured at 10 points per EGP, 500 points = 1 EGP, 50 points for the first check-in of the day. Don't change the rules.

1. **Link points to their source.** When `earnPurchasePoints` / `earnCheckinPoints` → `earnPoints` logs `points_earned`, include in `meta`: `{ reason, sourceType: "check_in" | "sale_plan" | "sale_package" | "sale_dropin" | "class_booked" | …, sourceActivityId }`. Pass the source through from the caller (log the source activity first, then earn). Apply the same in the `points_earn` RPC path so MONEY_RPC and legacy stay in parity. Old rows without the link stay as they are.
2. **Expose the org's points config to staff:** add `points: { earnPerEgp, redeemPerEgp, checkin, minRedeem }` (null when points are off) to `GET /front-desk/summary` and to `GET /me` for desk and owner roles.
3. Add `valueEgp` to each `points_earned` entry returned by `/activity` and `/clients/:id/activity` (`floor(amount / redeemPerEgp)`).

**Acceptance:** a new check-in produces a `points_earned` row whose `meta.sourceActivityId` is that check-in's activity id; parity tests pass.

---

## 4. Check-in (no behaviour change)

The backend already blocks a repeat within 60 s (`CHECKIN_BUFFER_MS`, code `just_checked_in`) and otherwise allows more check-ins, earning points only on the first of the day. **Keep that.** The new "already checked in today" warning is a front-end step that uses section 1's `lastCheckInToday`.

**Add to the `POST /check-ins` success response** (new fields): `firstToday: boolean` and `sessionsLeft` / `sessionsTotal` when a bundle was used (currently only in the notification text). Keep the 409 `just_checked_in` response, and include `lastCheckIn: { at, byName }` in it.

---

## 5. Class roster

**Where:** `POST /bookings/attendance` in `routes/desk.ts`.

1. **Skip no-op taps:** if the booking already has the requested attendance, return `{ ok: true, unchanged: true }` without updating or logging. (Today every tap is logged, so the feed shows "arrived" twice.)
2. **Keep `"booked"` as the undo value** (it already works). Log `booking_reset` when going back to booked from arrived or no-show, so the log stays truthful.
3. **Add bulk no-show:** `POST /bookings/attendance/bulk { classId, attendance: "no_show" }`. Desk roles only, tenant-checked. Marks every booking of that class still `booked` (not cancelled, not arrived) as `no_show`, logs one `booking_no_show` per booking, returns `{ ok: true, updated: n }`. Reject if the class hasn't started yet (`starts_at > now`), with code `class_not_started`.

**Acceptance:** repeated taps produce one log row; bulk marks only the remaining booked rows.

---

## 6. "Same as last time" renewal

**Why:** blocked check-ins and expired clients get one recommended action: renew the plan they last had, at today's catalog price.

**Where:** `clientsCore.ts` (`recentCutoff = 90 days`), `clientPlanStatus`.

1. Return the client's **most recent ended group plan regardless of age** (drop the 90-day cutoff for `lastGroupPlan`; keep any separate 90-day logic the "needs to renew" counts rely on, with a new field if needed).
2. Add to `lastGroupPlan` and to `currentPackage` (when expired or exhausted): `renewal: { offerId, onSale, price, durationMonths, credits }` resolved from the **current** catalog (`group_plan_types` / `class_series` / `bundle_types`). `offerId` uses the same ids the front end sells with (`pt:<planTypeId>`, `cs:<seriesId>`, bundle type id). `onSale: false` when the type is inactive or deleted, so the UI falls back to "Choose a plan".

**Acceptance:** an expired client from 6 months ago still gets a `renewal`; an off-sale plan returns `onSale: false`.

---

## 7. Class capacity, full classes and waitlist (schema change)

**Owner-approved rules:**
- A class with a capacity **blocks new bookings when full**; people can **join a waitlist** instead.
- **Auto-promotion:** when a seat frees up, the first person waiting is booked automatically and notified.
- **Payment on promotion:** covered by their plan if they have one that covers the class (same rules as a normal booking, including bundle credits); otherwise they're booked as an **unpaid drop-in** at the class price (`pay_status = 'pending'`), collected at the desk. **No automatic wallet charge.**
- **Cut-off:** no automatic promotion within **60 minutes** of the class start; after that, the desk decides from the roster.
- **Desk override:** front desk and owner can add someone to a full class anyway; the booking is flagged over capacity. Members can't.

### 7.1 Migration (one new file in `supabase/migrations/`)
- `class_series.capacity integer null check (capacity > 0)` — null = unlimited.
- `classes.capacity integer null check (capacity > 0)` — copied from the series when sessions are generated (`generateSeriesSessions` in `context.ts`), editable per class.
- `class_bookings.over_capacity boolean not null default false`.
- New table `class_waitlist`:
  - `id uuid pk default gen_random_uuid()`, `org_id uuid not null`, `class_id uuid not null references classes on delete cascade`, `client_id uuid not null references clients on delete cascade`
  - `status text not null default 'waiting' check (status in ('waiting','promoted','left','removed','expired'))`
  - `joined_at timestamptz not null default now()`, `resolved_at timestamptz null`
  - `promoted_booking_id uuid null references class_bookings`, `added_by uuid null` (staff profile id, null when the member joined)
  - unique partial index on `(class_id, client_id) where status = 'waiting'`; index on `(class_id, status, joined_at)`
  - RLS enabled, matching the other tables (edge functions use the service role; members may read their own rows if the member app reads directly).
- Booked count everywhere = `class_bookings` for the class with `attendance <> 'cancelled'`.

### 7.2 Booking with a lock (no overbooking under concurrency)
Add an RPC (e.g. `book_class_seat(p_class_id, p_client_id, p_coverage, p_price, p_pay_method, p_pay_status, p_over_capacity, …)`) that locks the class row (`select … for update`), counts live bookings, and inserts only if `capacity is null or count < capacity or p_over_capacity`. Return a full result as `{ ok: false, code: 'class_full', capacity, booked, waitlistCount }`. Use it from **every** booking path:
- member booking `POST /client/classes/:id/book` (`routes/client-app.ts`)
- desk drop-in in class mode `POST /drop-ins`
- any other place that inserts into `class_bookings`

Errors return HTTP **409** with `code: "class_full"`, plus `capacity`, `booked`, `waitlistCount`.

**Desk override:** `POST /drop-ins` (class mode) accepts `overCapacity: true` only for `dept_head` / `front_desk`; sets `over_capacity = true` and logs `class_over_capacity`.

### 7.3 Waitlist endpoints
- Member: `POST /client/classes/:id/waitlist` (join), `POST /client/classes/:id/waitlist/leave`. Join only when the class is full, not started, and the member isn't already booked or waiting.
- Desk: `POST /classes/:id/waitlist { clientId }` (add), `POST /waitlist/:id/remove`. Desk roles, tenant-checked.
- Responses return `{ position, waitlistCount }`.

### 7.4 Promotion
Run `promoteFromWaitlist(classId)` after anything that frees a seat or adds capacity:
- member cancels a booking (`POST /client/bookings/:id/cancel`)
- staff cancels a booking, or a booking is otherwise set to `cancelled`
- capacity is raised (class or series update)

It promotes in `joined_at` order while there are free seats **and** `starts_at - now > 60 min`:
1. Decide coverage with the normal booking rules: an active covering plan → `coverage = 'plan'` (spend bundle credits exactly as a normal booking would); otherwise `coverage = 'drop_in'`, `price_egp = class price`, `pay_status = 'pending'`, no wallet debit.
2. Book via the locked RPC, mark the waitlist row `promoted` with `promoted_booking_id`, set `resolved_at`.
3. `notifyClient(orgId, clientId, "waitlist_promoted", { title: "You're in: {class}", body: "{time}. {Pay at the desk: 150 EGP | Covered by your plan}.", push: true })`.
4. `logActivity(orgId, "waitlist_promoted", { clientId, meta: { classId, title, coverage, bookingId } })`.

Must be safe under concurrency (the locked RPC handles seats; the waitlist row update is compare-and-set on `status = 'waiting'`).

### 7.5 Expiry and class cancellation
- When a class starts, remaining `waiting` rows become `expired` (sweep on read in the class and roster endpoints, plus the existing automation if there's a scheduler; see `docs/progress/0020…automation.md`).
- When staff cancel a class (`POST /classes/cancel`), waiting rows become `removed` and those clients get a `waitlist_class_cancelled` notification.

### 7.6 Read endpoints (new fields)
- `GET /classes` (and the today's-classes / desk lists): add `capacity`, `bookedCount` (already there), `waitlistCount`, `isFull`.
- `GET /classes/:id/bookings` (roster): add `capacity`, `waitlist: [{ id, clientId, clientName, joinedAt, position }]`, and `overCapacity` per booking.
- Member app class list and detail: `capacity`, `bookedCount`, `isFull`, `myWaitlist: { position } | null`.

### 7.7 Catalog
- Class series create/update and class update endpoints accept `capacity` (integer ≥ 1 or null), validated with the existing body schemas (`_shared/validate.ts`). Raising capacity triggers promotion (7.4).
- Lowering capacity below the current bookings is allowed; it doesn't cancel anyone. The class is simply full until bookings drop.

### 7.8 New activity types (log them; their readable text is added on the front end)
`waitlist_joined`, `waitlist_left`, `waitlist_removed`, `waitlist_promoted`, `class_over_capacity`, `booking_reset`.

**Acceptance for section 7:**
- Two parallel bookings for the last seat: exactly one succeeds, the other gets `class_full`.
- Cancel a booking 3 h before class → first waiting client is booked and notified; 30 min before → nobody is promoted.
- A promoted pay-per-class client shows as unpaid in the roster and can be collected with the existing `POST /bookings/collect`.
- Desk override books over capacity with `over_capacity = true`; a member can't.
- Class start expires the waitlist; class cancel removes it with notifications.

---

## 8. Shared API client and types (data layer only)

So the front end can consume the above without touching UI:
- `src/shared/types/`: extend the client type (section 1), activity entry (`clientId`, `valueEgp`, points `meta`), class (`capacity`, `waitlistCount`, `isFull`), booking (`overCapacity`), and add a `WaitlistEntry` type and a points config type.
- `src/shared/api/`: add calls for `GET /clients/:id/activity`, bulk attendance, waitlist join/leave/add/remove, and pass `overCapacity` on drop-ins.
- `e2e/mocks.ts`: add mock responses for the new fields and routes. Per `CLAUDE.md`, don't run the e2e, screenshot or visual tests unless the owner asks for that run.
- Don't change any screen, component or CSS.

---

## 9. Deliverables checklist

- [ ] One migration file (section 7.1), tested locally with the GATE checklist; rollback steps written in the PR.
- [ ] Edge function changes for sections 1–7, following `backend-guidelines.md` (validation, errors `{ error, code }`, tenant checks, roles).
- [ ] Contract tests and `routes.md` updated for every new or changed route; money parity tests pass.
- [ ] `database.types.ts` regenerated.
- [ ] Shared API and types (section 8), mocks updated, `npm run check` and `npm run build` pass (no e2e or visual runs unless the owner asks).
- [ ] PR to `dev` describing each section, the migration, the rollback, and the production steps that need the co-founder's go-ahead. No AI attribution.

Open to the owner, not to the agent: when to apply the migration to production (co-founder go-ahead) and when to deploy the functions from `main`.
