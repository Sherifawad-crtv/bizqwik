# Working in this repo (Bizqwik business app)

## UI: the design system comes first
- **Before building or changing any screen, read `DESIGN_SYSTEM.md`** and use the
  component it names for what you need. Don't hand-build cards, rows, buttons,
  tags, pills, chips or big numbers.
- Code lives in `src/app/` (frame), `src/design-system/` (tokens + library),
  `src/shared/` (cross-feature code and business components) and
  `src/features/<area>/`. A feature never imports another feature or `app/`.
- Each feature has three layers: `data/` (its server calls, `<area>Repository.ts`),
  `domain/` (pure rules and form checks: no React, no server calls) and
  `presentation/` (screens, CSS and `hooks/`), plus `index.ts` for what the app
  uses and `routes/` for lazy-loaded screens. Screens get data and actions only
  from their feature's `presentation/hooks/`, never from `data/` or `shared/api`
  directly; a rule (what's valid, what's shown, what's allowed) goes in `domain/`.
  `npm run ds` enforces the direction.
- Features follow the app's tabs (`frontdesk`, `catalog`, `coaches`…). Code only
  one tab uses stays in that tab. A business thing several tabs use gets its own
  `shared/<thing>/` folder (e.g. `shared/classes/`: its sheets and rules) instead
  of being scattered over `shared/components`, `shared/domain`… Server calls stay
  in `shared/api/` and types in `shared/types/`. A piece moves to shared only
  when a second tab needs it.
- Data types belong to the architecture too: a type only one feature uses lives
  in that feature's `domain/types.ts` (its models; `data/` and `presentation/`
  import them from there). `src/shared/types/` (one file per topic) holds only types several
  features or `shared/` itself use. A new type starts in its feature and moves
  to shared only when a second feature needs it. The one exception is
  `src/shared/database.types.ts`: it's generated from the database schema
  (`supabase gen types`), so it stays at that path and is never edited by hand.
- If the library doesn't have what you need: likely reused → build it in
  `src/design-system/components/` (generic) or `src/shared/components/`
  (business), using only tokens, and **add it to the directory in
  `DESIGN_SYSTEM.md` in the same change**. Used by one feature only → keep it in
  that feature's folder.
- Design values are edited only in `src/design-system/tokens/tokens.json`, then
  `npm run tokens` (commit the generated `tokens.css` / `tokens.ts`). Colour
  names follow `color-[element]-[priority]-[state]`; never type a raw colour.
- Class names follow `bq-<feature>-<file>-<part>` and say what the part *is*
  (`-class-time`, `-empty`, `-back`), never its position or a number
  (`-text-2`, `-row-3`, `-box`).
- A screen's CSS classes are its own: don't reuse another screen's, another
  feature's, or a design-system component's internal classes. Use only the
  public library classes listed in `DESIGN_SYSTEM.md`, or make a shared component.
- Sizes that have a token use it (`--size-control` 48px, `--size-control-md`
  40px, `--size-control-sm` 36px, `--size-touch` 44px, `--size-column` 420px, `--size-page` 1440px (desktop page content),
  `--size-aside` 400px (desktop side column), `--size-nav` 220px (builder page section nav), `--size-label-column` 110px, `--size-tile-min` 140px, `--size-kpi-min` 150px,
  `--size-logo-auth-min/max`); a new size that repeats gets a token in `tokens.json`.
- **Desktop screens fill the page area beside the sidebar, in every role's app (front desk, coach, founder,
  accountant, ops, solo), up to `--size-page` (1440px); beyond that the page stays 1440px and is centred.**
  The limit is set once, in the shell (`Shell.css`: the header and body padding), so the title and the page
  line up. A screen never sets its own `max-width` or pins a narrow column to one side; lay it out with fluid
  grids (`minmax`, `fr`, `auto-fit`) so it adapts. Only overlays (sheets, the QR scanner) and single-purpose
  cards have their own width limit.
- These three rules are not checked automatically: check every new or changed
  class and size against them while writing it, and fix it in the same change.
- `npm run check` must pass: tokens up to date, build, lint, first-download size,
  motion (≤350ms, tokens only) and `npm run ds` (every component documented, no
  local copies, import rules, no new hand-built UI).

## Workflow
- Commits are authored as the owner: `Sherifawad-crtv <sherif.awaadd@gmail.com>`
  (`git config user.name/user.email`). Never add `Co-Authored-By: Claude`,
  `Claude-Session:` or any other AI attribution to commits, pull requests,
  branch names or anything pushed.
- Backend functions are deployed only from a commit on `main`, after merging,
  never from a feature branch.
- A button that saves, sends or checks in shows a spinner while it works: pass `loading` to `Button`.
  It keeps its label and size; never swap the label for "Saving…" or "…", and never hand-build a spinner
  button. The behaviour lives in the one `Button` component, so every CTA gets it.
- A primary button that needs input stays disabled until the form is valid (see
  DESIGN_SYSTEM.md, Screen patterns). Only where input is needed; never on
  buttons that need none.
- Front-end work goes to the `dev` branch first, never straight to `main`. The
  owner checks the dev preview and says "ship it" before `dev` is merged to `main`.
- Dev and production share **one database and backend**: local and dev work is
  linked to **production**. **Production database changes go only through
  migrations**: a migration file merged to `main` and tested on the local stack
  (`supabase/`, GATE checklist) may be applied to production from `main` with a
  co-founder's explicit go-ahead, after the live edge functions are backed up and
  the rollback steps are written down. Apply only the new migration files, never
  the baseline.
- **Direct SQL on production is allowed only with the owner's permission, asked
  every time.** This covers ad-hoc SQL, data edits, imports, seeding and deletes,
  whether run from scripts, the CLI, the Supabase tools or the dashboard. Before
  running any, say exactly what it will change (tables, row counts, amounts) and
  what the undo is, then wait for an explicit yes for that statement. Approval
  for one statement does not carry over to the next. Schema changes still go
  only through migrations as described above.
- Never change edge functions, Supabase/Vercel settings, secrets, or anything that
  sends to or charges real people without the owner's explicit confirmation.
- Test saves on the dev preview only in the Demo Fitness Club org.
- **Do not run the e2e tests, specs, screenshot scripts or the visual tests (Playwright) unless the owner
  asks for that specific run.** Nothing in CI, a hook or `npm run check` runs them (tests are being moved to a
  separate method), so there is no reason to run them "to be safe" after a change. Verify with
  `npm run check` and `npm run build` only. If a change looks like it needs a visual or e2e check, say so and
  wait for a yes. A failing or stale spec or snapshot is reported to the owner, never fixed or refreshed on
  your own initiative. Unasked runs cost time and have been objected to repeatedly.
- Tests (run only when asked): `npm run test:e2e` (Playwright, mocked backend). `e2e/visual.spec.ts`
  compares every main screen's computed styles with `e2e/visual-baseline/`;
  refresh it (`UPDATE_VISUAL=1`) only when a change is meant to look different. Use `npm run build`
  (runs `tsc -b`), not `tsc --noEmit`.
