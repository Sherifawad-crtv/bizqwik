# Bizqwik design system

**Read this before building or changing any screen.** Every piece of UI comes
from the library below, every value from a token. `npm run check` enforces it.

The app follows Apple's Human Interface Guidelines for behaviour and motion
(not for looks): iOS-style transitions, press feedback, sheets and tab bar.

---

## 0. Where things live

```
src/
  app/            the frame: routes (App), Home, Shell, BottomNav, Sidebar,
                  RouteTransition, PullToRefresh, Splash, Fab, guards
  design-system/
    tokens/       tokens.json  ← the ONLY place design values are edited
                  tokens.css / tokens.ts  ← generated (npm run tokens), never edit
    components/   the library: brand-agnostic building blocks (Card, Button, Sheet…)
    motion/       motion scale (motion.ts), useTween, useReducedMotion
    hooks/        device hooks (useIsMobile, useIsWide, useKeyboardInset, useSticky)
    theme.ts      setBrandColor(): recolour the app from one hex
    styles.css    all design-system CSS in cascade order: base, interaction,
                  typography, layout, then one Name.css per component
  shared/
    components/   business pieces used by two or more features (PlanPill, ClassSheet…)
    api/          backend client, useAsync, Supabase client
    screen/       screen plumbing: useSetHeader, floating actions, Back, nav
    …             types, auth, format, months, locations, other cross-feature code
  features/       one folder per business area: auth, account, coaches, clients,
                  frontdesk, catalog, classes, money, accounting, manage, ops
```

**Import rules** (`npm run ds` fails otherwise):
- A feature uses `design-system/` and `shared/`, and its own folder. Never another
  feature, never `app/`.
- `shared/` never uses `features/` or `app/`.
- `design-system/` stands alone: it never uses `features/`, `app/` or `shared/`.
  Its components take plain props (no API types, no business wording), and
  the display helpers they need live in `design-system/format.ts`.
- `app/` may use anything (it puts the screens together).

**Where a new piece goes:**
- Likely to be used on more than one screen or by more than one feature → the
  library (`design-system/components/`) if it's a generic building block, or
  `shared/components/` if it's a business piece. Add it to the directory below in
  the same change.
- Otherwise it stays in its feature folder. When a second feature needs it, it's
  audited and moved up (never imported across features).

---

## 1. Foundations (tokens)

All values come from `src/design-system/tokens/tokens.json` (W3C Design Tokens
format). Style Dictionary generates `tokens.css` (CSS variables) and `tokens.ts`
(constants for code). **Never type a raw value that a token covers**: no hex, no
rgba, no hand-picked shadow.

Two layers:
- **Primitives** (`--primitive-color-brand-500`, `--primitive-color-neutral-100`…):
  raw values with no meaning. **Screens never use them.**
- **Semantic tokens**: say what a value is for and point at primitives. This is
  what screens use.

### Colour: `color-[ui element]-[priority]-[state]`

| Part | Values |
|---|---|
| UI element | `bg-canvas` (page), `bg-surface` (cards, sheets), `bg-fill` (buttons, controls, tints), `bg-overlay` (scrims), `bg-media` (camera), `bg-qr`, `text`, `icon`, `border`, `mask` |
| Priority | `primary` · `secondary` · `tertiary` · `accent` (brand) · `on-fill` / `on-media` (on top of a fill / the camera) · `success` `warning` `danger` `info` · `status-paid` `status-logging` `status-settled` `status-frozen` `status-danger` |
| State | `default` · `active` (pressed) · `selected` · `hover` · `disabled` (+ a few variants: `strong`, `translucent`, `glass`) |

The state is always written, even when it's `default`.

| Token | Use |
|---|---|
| `--color-bg-canvas-default` | page background |
| `--color-bg-canvas-translucent` / `-translucent-strong` | title bar / sticky header over scrolling content |
| `--color-bg-surface-primary-default` | cards, groups, fields and chips: white |
| `--color-bg-surface-sidebar-default` | the desktop sidebar |
| `--color-bg-surface-secondary-default` | inner fills: segmented tracks, search fields, neutral tags |
| `--color-bg-surface-glass-default` | frosted tab bar |
| `--color-bg-sky-top` / `-middle` / `-low` / `-glow` (+ `-muted-*`) | the violet sky of a `SkyHeader` (grey for a plan that has ended) |
| `--color-bg-glass-on-sky` / `-tile` | frosted fills on the sky: chips and round buttons / quick-pass tiles and light glass buttons |
| `--color-bg-fill-on-sky-default` | the solid white button on the sky |
| `--color-text-on-sky-default` / `-secondary` | text on the sky |
| `--color-bg-fill-primary-default` / `-active` | primary button, active control, chart bars / pressed |
| `--color-bg-fill-warning-strong` | amber fill for the ending-soon ring arc and bar |
| `--color-bg-fill-accent-default` / `-selected` / `-active` / `-strong` | soft brand tints / selected item / highlighted band / decorative light brand |
| `--color-bg-fill-accent-tile` / `-tag` | icon tiles, soft buttons and info banners (#F3F1FF) / the Next tag, recommended tag and avatars (#E7E3FF) |
| `--color-bg-fill-primary-disabled` | a primary button that is not ready (pale violet) |
| `--color-bg-fill-danger-strong` | a destructive button: solid red |
| `--color-bg-fill-inverse-default` | a selected filter chip: ink with white text |
| `--color-bg-overlay-default` / `-dim` / `-photo` | sheet scrim / screen underneath a push / fade over a photo |
| `--color-text-primary-default` / `secondary` / `tertiary` | text: primary, secondary, tertiary (icons: `--color-icon-*`) |
| `--color-text-on-fill-default` | text on a primary fill |
| `--color-text-accent-default` / `-strong` | brand-coloured text / text on the light brand fill |
| `--color-border-primary-default` | dividers and field outlines (cards have **no** stroke) |

**Status colours, both ways:** general names (`success`, `warning`, `info`,
`danger`, `accent`) and business names that point at them (`status-paid` →
success, `status-logging` → warning, `status-frozen` → info, `status-settled` →
accent, `status-danger` → danger). Use the business name where the screen means
that business state.

**Tones** (`bq-tone-<name>` sets `--tone-fg` / `--tone-bg`): `neutral`, `primary`,
`logging`, `settled`, `paid`, `danger`, `frozen`, and `next` (the Next class tag). Tag and StatusBadge take a tone. `frozen` and `neutral` are both grey: No plan and Frozen.

**Brand theme:** every brand colour points at `--primitive-color-brand-*`.
`setBrandColor("#hex")` (`design-system/theme.ts`) recolours the whole app;
`setBrandColor(null)` restores Bizqwik violet. (Not wired to gym data yet.)

### Text styles: Apple's role names, Bizqwik's sizes

Screens pick a role, never a pixel size. Each role has `--text-<role>-size` and
`--text-<role>-weight`, and a class `bq-text-<role>`.

| Role | Size / weight | Class | Typical use |
|---|---|---|---|
| Large Title | 30 / 800 | `bq-text-large-title` | the biggest heading |
| Title 1 | 26 / 800 | `bq-text-title-1`, `bq-title` (page title with spacing) | page titles |
| Title 2 | 20 / 700 | `bq-text-title-2`, `bq-h2` | section titles, names on sheets |
| Title 3 | 18 / 700 | `--text-title-3-*` | small titles (title pill, payment cards, plan names) |
| Headline | 16 / 700 | `bq-text-headline`, `bq-h3` | row titles |
| Callout | 16 / 500 | `bq-text-callout` | larger body text |
| Body | 15 / 500 | `bq-text-body` | body text |
| Subheadline | 14 / 500 | `bq-text-subheadline` | secondary lines |
| Footnote | 13 / 500 | `bq-text-footnote` | small print |
| Caption 1 / 2 | 12 / 11, 500 | `bq-text-caption-1` / `-2` | captions |
| Label | 13 / 600 Urbanist, sentence case | `bq-label` | field labels and card labels |
| Section label | 10.5 / 400 Space Mono, uppercase, .08em | `bq-section-label` | day headers, sheet eyebrows and table headers **only**. Arabic: Readex Pro 600, no tracking |
| Meta | 13 / 500 Urbanist, tabular figures | `bq-meta` | meta lines and numbers |
| Note | 13 / 400 body | `bq-note` | a sentence or meta line under a title (sans) |
| Stat XL / Hero / LG / MD / SM | 56 / 48 / 30 / 24 / 20, 800 | `bq-stat-xl / lg / md / sm`, `--text-stat-hero-*` | big numbers (Hero: a screen's main money figure) |
| Stat Display / Display LG | 84 / 120, 300 (light) | `--text-stat-display-*`, `--text-stat-display-lg-*` | the one big light number on a sky (checked in today) |

Fonts: `--font-family-body` (Urbanist) for all UI text, Readex Pro for Arabic,
`--font-family-mono` (Space Mono) **only** for the section label (day headers,
sheet eyebrows, table headers). Monospace appears nowhere else: no tabs, segmented
controls, badges, tags, times, chips or field labels. `tabular` for figures that
must not change width.

### Spacing

A 4px grid. Every gap, padding and margin uses one of these:

| Step | px | For |
|---|---|---|
| `--space-px` | 1 | hairline: a 1px gap that shows a grid line |
| `--space-0-5` / `-0-75` / `-1-25` / `-1-5` | 2 / 3 / 5 / 6 | half-steps for tight gaps inside small parts (pills, segmented track, labels) |
| `--space-2-5` / `-2-75` / `-3-5` / `-4-5` / `-8-5` | 10 / 11 / 14 / 18 / 34 | the handover's own steps: sheet top padding and gap, banner padding, card and row padding, sheet bottom padding |
| `--space-1` · `-2` · `-3` · `-4` · `-5` · `-6` · `-8` | 4 · 8 · 12 · 16 · 20 · 24 · 32 | everyday spacing |
| `--space-10` · `-12` · `-16` · `-24` | 40 · 48 · 64 · 96 | page-level layout (desktop margins, big hero padding) |

A value between two steps goes to the nearest one; a tie goes to the multiple of 8. Page side gutter is 16; cards pad 20 (`md`) or
14×16 (`sm`).

### Corner radius: one value per kind; nested shapes follow outer = inner + padding

| Token | px | Kind |
|---|---|---|
| `--radius-card` | 20 | every surface on a page: cards, tiles, charts, hero, list cards |
| `--radius-panel` | 22 | desktop cards, tables and side panels |
| `--radius-sheet` | 32 | top corners of bottom sheets |
| `--radius-item` | 16 | fields, payment tiles, inner tiles |
| `--radius-row` | 18 | picker rows, nudges, mini stats |
| `--radius-banner` | 14 | error, info and success banners |
| `--radius-tile` / `-tile-sm` | 12 / 10 | icon tiles (36 and 30) |
| `--radius-skeleton` / `-segment` | 8 / 3 | loading skeletons / usage meter segments |
| `--radius-chip` | 999 | chips, badges and tags are pills |
| `--radius-bar` | 999 | progress bars |
| `--radius-button` | 999 | all buttons are pills |
| `--radius-float` | 32 | floating action container (button 24 + padding 8) |
| `--radius-full` | 999 | pills, circles, avatars, switches, the tab bar |

### Sizes: fixed widths and heights that several parts share

| Token | px | Use |
|---|---|---|
| `--size-button` / `-secondary` / `-tall` | 54 / 50 / 60 | primary button / secondary button / two-line primary (action + consequence) |
| `--size-control` | 52 | height of text fields and selects |
| `--size-control-md` | 40 | the action button in a panel header, and what sits in a row with it |
| `--size-control-sm` | 38 | compact controls: small buttons, icon buttons |
| `--size-sheet-mid` | 560 | centred sheet on a tablet (768–1023px) |
| `--size-sheet-side` | 440 | side sheet on a desktop: every sheet opens from the inline-end edge |
| `--size-touch` | 44 | smallest size of anything tappable |
| `--size-chip` / `--size-search` | 36 / 46 | filter chip height / search field height (50 on the sky) |
| `--size-tile` / `-tile-sm` / `-tile-lg` | 36 / 30 / 48 | icon tiles: rows, history rows, empty states |
| `--size-close` / `--size-check` / `--size-radio` / `--size-success` | 32 / 34 / 24 / 76 | sheet ✕ and back circle / attendance circle / radio ring / success circle |
| `--size-row` / `-row-option` / `-who` / `-meter` | 56 / 60 / 64 / 8 | list row, option row and picker row minimum heights / usage meter segment height |
| `--size-control-lg` | 56 | height of a prominent action on a desktop page (the desk's quick-action tiles) |
| `--size-page` | 1440 | widest a desktop page's content gets; beyond it the page stays this wide and is centred (set once, in the shell) |
| `--size-panel` | 430 | width of the client profile panel beside the clients table |
| `--size-aside` | 400 | width of the side column on a desktop page (next to the main column) |
| `--size-column` | 420 | max width of one-column content: sheets, the QR scanner, phone sign-in cards, the floating bookings bar |
| `--size-label-column` | 110 | width of the label column in a detail sheet's label / value rows |
| `--size-tile-min` | 140 | narrowest a summary tile gets before the row wraps (or scrolls sideways on a phone) |
| `--size-kpi-min` | 150 | narrowest a KPI tile gets before the row wraps |
| `--size-logo-auth-min` / `-max` | 34 / 42 | the sign-in screens' logo height, narrowest phone to wide screen |

A size used in one place stays a plain value; a size that repeats gets a token here.

### Motion (`--duration-*`, `--ease-*`; in code `design-system/motion/motion.ts`)

Nothing moves for more than **350ms** (`npm run motion` fails otherwise). One
curve (`--ease-standard`, the iOS standard) and one gentle `--ease-spring` for
confirmations.

| Token / constant | ms | For |
|---|---|---|
| `--duration-quick` / `QUICK_MS` | 150 | fades, colour changes, presses, tooltips, titles |
| `--duration-standard` / `STANDARD_MS` | 250 | things appearing: banners, rows, content |
| `--duration-control` / `CONTROL_MS` | 300 | controls that travel: switches, sliding pills, reveals |
| `--duration-screen` / `SCREEN_MS` | 340 | pushing into / backing out of a screen, sheets opening |
| `--duration-sheet-out` / `SHEET_OUT_MS` | 280 | sheets closing |

Build transitions with `tr(props, ms)`. Under Reduce Motion, movement becomes a
fade (`useReducedMotion`), never nothing.

### Lines

| Token | For |
|---|---|
| `--border-divider` | the line between rows, grid cells and under sticky headers (`border-bottom: var(--border-divider)`) |
| `--border-outline` | the outline of fields and outlined controls |

### Elevation

| Token | For |
|---|---|
| `--shadow-float` | things that float over the page: sheets, tab bar, floating actions |
| `--shadow-push` | the edge of a screen sliding in |
| `--shadow-raised` | small floating control (pull-to-refresh) |
| `--shadow-lifted` | a card picked up / floating while scrolling |
| `--shadow-thumb` | switch knob |
| `--shadow-sheet` | the bottom sheet and side sheet |
| `--shadow-segment` | the selected option of a segmented control |
| `--shadow-fab` / `--shadow-cta` | brand glow under the FAB / a big call to action |
| `--shadow-glass-highlight` | inner top highlight of the frosted tab bar (not used: frosted surfaces carry no highlight line) |
| `--shadow-glass` | what lifts a frosted glass surface (chips, glass buttons, quick-pass tiles) |

Cards don't have shadows.

---

## 2. Library: "I need… → use…" (`src/design-system/components/`)

### Surfaces and layout

| I need | Use | Notes |
|---|---|---|
| A card / any surface on a page | `Card` (`pad="sm"/"md"/"lg"/"none"`, `clip`) or `cardClass()` for a non-div | no stroke, radius 20 (22 on desktop panels) |
| A card with a small label and sub-line on top | `SectionCard` | Overview / Accounting sections |
| A list of rows | `<Card pad="none" clip>` + `ListRow` (`divider`, `density="compact"`) or `listRowClass()` | last row: `divider={false}` |
| A list whose rows are added / removed | wrap rows in `MotionList` | rows grow in and fold away |
| A section heading (title · count · action) | `SectionHeader` | |
| A header on the violet sky (Desk, client profile) | `SkyHeader` (`tone="muted"` for the grey one: a plan that has ended) | gradient from tokens (`color-bg-sky-*`); on it use only frosted glass or solid white, never a line |
| A screen's title and Back | `useSetHeader({ kicker, title })` (+ `useBackAction(fn)` on sub-pages) | `shared/screen/`; the Shell draws the bar |
| A sub-page's main buttons | `useFloatingActions(<Button…/>)` | `shared/screen/`; they float in the tab bar's place |
| A collapsible section | `Reveal` | |
| Loading: whole screen / part of one | `Spinner` (skeleton) / `InlineSpinner` | content fades in automatically |
| Loading: the rows of a list in a card (the rest of the screen is already there) | `SkeletonRows` (`count`) | never a full-screen spinner |
| Nothing to show yet | `EmptyState` | `compact` for a section inside a page: one short line and one primary button, no tall box; leave it off when the empty state is the page's only content |
| A form or action error / an info or success note | `ErrorBanner` (`tone` error / info / success) or class `bq-error` | radius 14, 18 px icon |

### Controls

| I need | Use | Notes |
|---|---|---|
| A button | `Button` (`variant` primary / secondary (white, on the canvas) / tonal (grey, on white) / soft (violet tint) / quiet (violet text) / danger (solid red); on a `SkyHeader`: `onSky` solid white, `glass` light frosted, `frost` strong frosted; `size` sm 38 / md / tall 60; `sub` adds the second line ("Uses 1 class"); `fullWidth`, `loading`) | never style a `<button>` by hand. A button that is working (saving, sending, checking in) gets `loading`: it keeps its label and size, shows a spinner over it and can't be pressed again. Never swap its label for "Saving…" or "…" |
| An icon-only round button | `IconButton` (`icon`, `label`, `tone`; `tone="glass"` on a `SkyHeader`) | `label` is required |
| An editor with several fields (a plan, a PT bundle) | `BuilderPage` (`sections`, `onSave`, success props) | a bottom sheet on a phone; on desktop a full page with Close and Save on top and a section nav on the left |
| Everything you can do to a list row (edit, duplicate, delete) | `RowMenu` | the "⋯" at the end of the row; `items` with `danger` last and red; pair delete with `ConfirmSheet`; never an inline trash icon |
| A selectable filter / choice | `Chip` (`count` after the label) + `ChipGroup` (`scroll`: one row that scrolls sideways) | `size="sm"` for dense rows |
| A filter that is already applied (Ending soon ✕) | `RemovableChip` | dark; the ✕ takes it away |
| How much of a plan is left, on a client card (ring with a short text inside) | `PlanRing` (`value` 0–1, `text`, `tone`) | follows the reading direction |
| A small frosted pill on the sky (a count with a label) | class `bq-glass-chip`; quick-pass tile: `Button variant="frost"` + class `bq-glass-tile` | fill + blur + soft shadow, no stroke |
| How much of a plan or a pack is left (thin progress bar) | `CapacityBar` | `value` 0–1, `tone="warning"` when nearly out |
| 2–4 mutually exclusive views | `Segmented` | sliding pill |
| Months to pick from | `YearMonthStrip` | |
| On / off | `SwitchVisual` inside a row button | |
| A stepper (− 1 +) | `Stepper` | |
| A search box | `SearchField` | magnifier + text; a sheet never asks to discard what's typed in it |
| A text / number field | `TextField` | from `FormField.tsx` |
| A choice from a list | `SelectField` | from `FormField.tsx` |
| A date | `DateField` · a time: `TimeWheelField` | |
| A QR scan | `QrScanner` | |

### Sheets and confirmation

| I need | Use | Notes |
|---|---|---|
| A bottom sheet (dialog on desktop) | `Sheet` | drag to dismiss, "Discard changes?" built in; `placement="side"` docks it to the right on desktop (a client's details); `useSheetSaved()` for a form that stays open after saving, so closing it doesn't ask to discard |
| "Are you sure?" | `ConfirmSheet` | `recap` (label/value rows) shows what will happen before the button; `cancelLabel` for translated screens |
| A sheet's heading (avatar or back arrow, title, sub line or badge, ✕) | `SheetHeading` (`lead`, `sub`, `badge`, `onBack`, `onClose`, `kicker`) | the ✕ replaces every Cancel button; pass translated `closeLabel` / `backLabel` |
| Why something can't be done (calm, never red) | `ReasonCard` (`icon`, `title`, `detail`) | "Her 10-Class Bundle is used up" |
| The one thing we recommend, with its button | `RecommendedOption` (`tag`, `title`, `detail`, `price`, `cta`, `ctaSub`) | the button states the price: "Renew · 600 EGP" |
| Other ways in / a list of choices | `OptionList` + `OptionRow` (`icon`, `title`, `detail`; `selected` makes it a radio row with `price`) | a way in has a chevron; a choice has a ring |
| "Who's it for?" / any choose-one line in a sheet | `PickerRow` (`lead`, `label`, `value`, `placeholder`, `changeLabel`) | |
| An icon in a small rounded square | `IconTile` (`tone`, `size`) | the start of a row or card |
| How many classes or sessions are left | `UsageMeter` (`total`, `left`, `using`) | one segment each: left, this visit, used |
| A gentle amber prompt with one button | `Nudge` (`title`, `sub`, `action`) | "Ends in 3 days · Renew" |
| Three small facts side by side | `MiniStats` (`items`) | show only numbers the backend returns |
| The circle that marks someone here | `AttendanceToggle` (`state`, `onToggle`, `label`) | empty, here (green), no-show (red) |
| Someone waiting for a seat | `WaitlistRow` (`position`, `name`, `detail`, `bookLabel`, `onBook`) | in joining order |
| A done tick at the end of a save | `SheetSuccessIcon` + `useSheetSuccess` (`quiet` for routine edits) | |

### Data display

| I need | Use | Notes |
|---|---|---|
| A big money figure that changes | `Num` (inside a `bq-stat-*`) | glides to new values |
| The main figure + stats of a screen | `MoneyHero` | |
| The big revenue number (same on Overview, Money and the P&L) | `RevenueHero` (`value`, `delta`, `definition`, `detail`, chips as children) | `definition` says what the figure is: `revenueDefinition(net)` → "Net of refunds" / "Gross, before refunds"; revenue is net of refunds everywhere (`netOfRefunds`) |
| A KPI tile (icon · label · number · change) | `KpiTile` + `Delta` (just the change: put the period it is measured against in the tile `sub`, never inside the pill) | with under 2 full months of history show `FirstMonth` instead of a Delta (`hasHistoryForChange`); show no Delta while the period has nothing yet (a month just started) |
| A bar chart | `BarChart`; money over months: `RevenueChart` (shared, below) | |
| Month-by-month columns, grouped (two series side by side) or stacked, one axis, legend, latest value labelled | `ColumnChart` (`data`, `series`, `stacked`, `ariaLabel`) | founder Overview and a coach's earnings; always reads left to right |
| Horizontal bars with a label, a value and a share | `BarList` (`items`) | "Where the money came from" |
| The violet block that opens a founder screen | `GradientHeader` + `HeaderChip` | text on it is white; one big number and chips |
| Previous / next month with the month between | `MonthSwitcher` (`label`, `onPrev`, `onNext`, `canNext`) | Team, a coach's profile |
| A small pill label | `Tag` (`tone`) | Kids, location, Off sale, Next |
| A state with a dot | `StatusBadge` (`tone`) | ready-made ones in shared (below) |
| A person | `Avatar` | |
| An icon | `Icon` | Solar icons, `name` from `IconName` |

---

## 3. Shared business components (`src/shared/components/`)

Used by two or more features. Not generic enough for the library.

| I need | Use |
|---|---|
| Revenue vs payouts over months | `RevenueChart` (in `MoneyCharts.tsx`) |
| Share of a total as bars | `ShareBars` (in `MoneyCharts.tsx`) |
| A money chart's "no data yet" | `Empty` (in `MoneyCharts.tsx`) |
| A coach month's state | `StatePill` |
| A PT package's state | `PackageStatusPill` |
| A client's plan status (front desk / clients) | `PlanPill` |
| The home greeting with avatar | `HomeAvatar` |
| Add a session (coach scan / coach month) | `AddSessionSheet` |
| Invite a team member | `InviteFlow`, `InviteSheet` |
| Scan a member's QR (coach) | `ScanFlow` |
| The activity feed / logs | `ActivityPanel`, `Feed` (cards; `onPick` makes rows open a detail sheet), `ActivityTable` (the desk's one-row-per-event table; same `onPick`) |

### Classes (`src/shared/classes/`)

Everything about classes that several tabs use, in one folder: the sheets
below plus their rules (`classForm.ts`, `classTime.ts`). The server calls stay
in `shared/api/` and the types in `shared/types/classes.ts`.

| I need | Use |
|---|---|
| A class photo picker | `ClassPhotoField` |
| Create / edit a class | `ClassSheet` (form helpers in `shared/classes/classForm.ts`) |
| Create / edit a weekly class series | `SeriesSheet` |
| Choose a client (search, Add new client, Walk-in, then clients) | `ClientPicker` | check-in, drop-in, guest invitations, renewals: one picker everywhere |
| A class roster | `ClassRosterSheet` (a sheet) or `ClassRoster` (the same content, to put in a panel) |

Feature-only pieces (e.g. `LockedBanner`, `RollupTable`, `DayList`, `DaySessionsSheet` in
`features/coaches/`; `PaymentCards` in `features/frontdesk/`)
stay in their feature until a second feature needs them.

### App frame (used by `app/`, not by screens)

`Shell`, `BottomNav`, `Sidebar`, `RouteTransition`, `PullToRefresh`, `Fab`
(`fab/`), `Splash` / `LaunchGate`.

### Classes (for elements that must stay a plain element)

`bq-card(--sm/md/lg/clip)`, `bq-listrow(--compact/--divider)`, `bq-plain`,
`bq-tag`, `bq-badge`, `bq-tone-*`, `bq-iconbtn(--danger/neutral/plain)`,
`bq-chip`, `bq-stat-xl/lg/md/sm`, `bq-text-*`, `bq-label`, `bq-section-label`, `bq-meta`, `bq-note`, `bq-title`,
`bq-h2`, `bq-h3`, `bq-grow`, `bq-stack`, `bq-panel`, `bq-error`, `bq-btn*`,
press: `bq-scale`, `bq-still`, `bq-hit`, `bq-row`.

### Utilities (`src/design-system/utilities.css`)

Single-purpose classes for layout that repeats everywhere. Combine them instead
of writing a new class for a flex row with a gap.

| Kind | Classes |
|---|---|
| Layout | `bq-flex`, `bq-inline-flex`, `bq-grid`, `bq-block`, `bq-col`, `bq-wrap`, `bq-flex-1`, `bq-flex-none`, `bq-min-w-0`, `bq-relative`, `bq-w-full` |
| Alignment | `bq-items-center / baseline / start / end`, `bq-justify-center / between / end`, `bq-ml-auto` |
| Spacing | `bq-gap-N`, `bq-mt-N`, `bq-mb-N` where N is the token step (`bq-gap-2` = `--space-2` = 8px; `bq-gap-px`, `bq-mt-0-5`, `bq-gap-1-5` for the small steps) |
| Direction | `bq-flip-rtl` (an arrow or chevron that must point the other way in Arabic) |
| Text | `bq-fg-primary / secondary / tertiary` (text colour), `bq-text-left / center / right`, `bq-nowrap`, `bq-ellipsis`, `bq-overflow-hidden`, `bq-pointer` |

### Feature and component CSS

Anything more than a few utilities gets a named class in a CSS file next to the
component (`Bookings.tsx` → `Bookings.css`, imported at the top of the TSX):
`bq-<feature>-<file>-<part>`, e.g. `bq-frontdesk-bookings-class-item`. Values come from
tokens. Inline `style={{}}` is only for values computed at runtime (a chart bar's
height, a width that animates, a colour from data).

---

## 4. Screen patterns

**Width:** a desktop screen fills the page area beside the sidebar, in every role's app, up to `--size-page` (1440px); beyond that the page stays 1440px and is centred. The shell sets this once (header and body padding), so no screen sets its own `max-width` or sits pinned to one side; use fluid grids so content adapts. Only sheets, the scanner and single cards have their own width limit.

- **Tab screens** have the tab bar (+ FAB). **Sub-pages** (anything opened from a
  tab) have no tab bar: a sticky **Back** on the title's line, and their main
  actions float at the bottom (`useFloatingActions`).
- Tabs switch with a fade; going deeper slides in; Back slides out.
- One primary action per screen and per sheet; destructive actions go through `ConfirmSheet`.
- **Sheets:** a bottom sheet on a phone, a centred 560px sheet on a tablet, a 440px side sheet on a desktop, for every sheet. The heading has a ✕ (and a back arrow on inner steps). **No Cancel buttons** under actions: close with ✕, swipe or tap outside. Alternatives to the primary action are an option list, not more buttons.
- **Buttons are pills.** Primary 54px violet with `--shadow-cta`; secondary 50px (white on canvas, n150 on white); quiet; danger red; small 38px; tall 60px with a consequence line ("Check in Omar / Uses 1 class"). A button that charges states the amount and method.
- **Chips:** one row that scrolls sideways and never wraps; selected = ink fill with white text; the count follows the label in secondary text.
- **Status badge:** sentence case (Active, Ends in 5 days, PT only · 12 left, Frozen, Expired, No plan), a dot in `currentColor`; green = active, amber = ending soon, red = expired / errors / refunds, grey = no plan / frozen.
- **Colour:** violet is the brand accent only. Statuses use `success` (green), `warning` (amber) and `danger` (red); "ending soon" is always `warning`, never accent. No teal.
- **Business states are calm:** a normal state (no sessions left, frozen, plan ended) uses a neutral reason card, never red. Red is for errors and refunds.
- **Recommend from data and offer the next step:** a blocked check-in recommends the last plan ("Same as last time"); after a sale, offer "Check them in".
- **Layouts:** phone (< 768), tablet (768–1023: phone navigation with the floating tab bar and sheets, two-column content, sky full width) and desktop (≥ 1024).
- Money figures are `tabular`; changing figures use `Num`.
- **A button that needs input stays disabled until the input is valid** (drop-in,
  guest invitation, new client steps, refund, invite to app, assign coach, sell
  plan or package). **Always show the first unmet rule under a disabled button**
  ("Choose a class", "Enter an amount", an email that is taken or malformed, a
  refund above the limit). The check still runs on submit. Buttons that need no input (check-in, Arrived,
  confirmations, Back) are never disabled for lack of it. Server errors
  still show in an `ErrorBanner`.

---

### Vocabulary (coach and client screens)

One word per idea, everywhere: **Group** and **Private** (never "PT" or "1:1" in headings); package states **Active**, **Low**, **Expired**, **Exhausted**, **No plan**; the filter chip for the last two is "Expired + exhausted". Sentences are sans (`bq-note`); mono is only for the section label (`bq-section-label`). `QrScanner` takes `manual` for typing a code when the camera fails; `OverviewCards` takes `strip` for one scrolling row on a phone.

## Adding a component

1. **Check again**: can an existing component take a prop instead? Prefer that.
2. **Decide where it lives** (section 0): library, shared, or its feature.
3. **Build it as its own file** using only tokens and existing primitives. Its
   CSS goes in a file next to it (`Name.css`, `bq-*` classes). For a library
   component, add an `@import` for it to `src/design-system/styles.css` (so its
   classes work everywhere); a feature's own CSS uses a `bq-<feature>-` prefix.
4. **Library or shared? Add a row to the directory above** (what it's for, the
   name, its key props).
5. Use it from the screen; never build the same thing inline "just this once".
6. Add or extend an e2e test if it has behaviour.
7. Run `npm run check`. It fails if a library/shared component is missing from
   this file, an import crosses the rules in section 0, or any of these goes up
   (in TSX or CSS; leftovers are counted in `scripts/ds-baseline.json` and can
   only go down):
   - a row divider typed by hand, a styled `<button>`, or an extra-bold number at a raw pixel size
   - a raw colour, font size or corner radius (use the tokens)
   - off-scale spacing (use `--space-*`)
   - a static inline style (use a class)

Changing a design value: edit `tokens.json`, run `npm run tokens`, commit the
generated files too. Removing or renaming a component: update this file in the
same change.
