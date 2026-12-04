# Front Desk handover v3

Draft for owner review · Dec 4, 2026 · built from design branch commit b8123a4 · 107 screens.


## Decisions
1. **One look, built from master components** — Every screen is assembled from master components in src/design-system and src/shared. This design replaces the repo's old visual rules (DESIGN_SYSTEM.md, tokens), while the clean architecture stays exactly as it is. See Guidelines and tokens. _(Approved)_
2. **Status colours: green, amber, red** — Active = green · Ending soon = amber (#F6E7C4 / #946200, ring and bar #D99A0B) · Expired / no sessions = red · No plan / frozen = grey. Violet is the brand accent only. Sentence-case labels. _(Approved (amber))_
3. **Missing data is added to the backend** — Member since, points balance with its EGP value, visits this month, last visit, today's last check-in and class capacity come from the backend changes in BACKEND-CHANGES.md and are back on the profile. _(Approved (backend))_
4. **Desk: search plus one row of four actions** — Walk-in and Drop-in pass were the same sheet, so they are one Drop-in action beside New client, Guest pass and Renew. _(Approved)_
5. **Profile ••• opens a direct More actions sheet** — Same actions as the client sheet, minus what's already on the profile. _(Approved)_
6. **Profile shows at most two text actions + Call** — When ending, Renew and Check in show; Sell PT moves into More actions. _(Approved)_
7. **Activity reads like a story** — Points fold into the check-in or sale that earned them, shown with their money value; plain event names; rows aren't tappable. _(Approved)_
8. **Refunds are red** — The refund button is red and states the amount. _(Approved)_
9. **Disabled buttons always say why** — The first unmet rule shows under a disabled button. Replaces the old “only when not obvious” rule. _(Approved)_
10. **Drop-in ends with a success state** — Same success pattern as every other sheet, then closes. _(Approved)_
11. **Blocked check-in recommends the last plan** — Calm reason, “Same as last time” renewal at today's price as the one primary, other ways in as a quiet list. _(Approved)_
12. **After a sale, offer the check-in** — Renewing or creating a client ends with “Check them in”. Still a separate tap. _(Approved)_
13. **Warn before a second check-in today** — In the sheet and on the one-tap search result: when and by whom, then “Check in again” / “Again”. The 60-second double tap shows calmly (B9). _(Approved)_
14. **Drop-in opens in the likely mode** — Class when one starts within the hour, otherwise Walk-in; one “Who's it for?” row; “New person” in the picker. _(Approved)_
15. **“Plan still running” defaults to the plan** — Primary is “Check in on the plan”; charging anyway is the quiet option. _(Approved)_
16. **Client sheet: one primary, then a flat list** — No More options toggle; refund apart in red; renewal nudge when ending. _(Approved)_
17. **New client in 3 steps** — Who → Plan → Check and charge; plans as a priced list. _(Approved)_
18. **Roster: one tap per person** — A circle marks someone here (tap again to undo); Collect on unpaid; bulk no-show once the class has started. _(Approved)_
19. **No Cancel buttons under actions** — Close with ✕, swipe or tap outside. _(Approved)_
20. **Clients list: no second heading** — “New client” lives in the title row. _(Approved)_
21. **Tablet layout in v1** — 768–1023 px gets its own layout: phone navigation, two-column content, centred 560 px sheets (T1–T6). _(Approved (v1))_
22. **Full classes and waitlist** — A class with a capacity blocks new bookings when full and offers a waitlist. First in line is booked automatically when a seat frees up, until 60 minutes before the start. Promoted pay-per-class members are booked unpaid and collected at the desk. The desk can book over capacity; members can't. _(Approved)_
23. **Points shown with their money value** — Large point amounts show what they're worth, e.g. “earned 21,000 pts (42 EGP)”. _(Approved)_

## Rules for the builder
- These screenshots and `fd.css` are the source of truth. Every size, corner radius, padding, font, weight and colour is exact. Don't round values to the nearest token; add the token instead.
- Restyle the shared components first (sheet, button, field, segmented control, chip, badge, list group, empty state, success state), then the screens.
- Keep every behaviour that's in the code today; only the presentation changes, except where a decision above says otherwise. Don't add anything that isn't in these screens.
- Fonts: Urbanist for all UI, Readex Pro for Arabic, Space Mono only for small section labels (day headers, sheet eyebrows, table headers). Confirm all three load on iPhone Safari.
- No outlines on cards, sheets, chips, fields or glass. Violet #5A41FF is the only brand accent. Statuses use the standard tones: green (active), amber (ending soon), red (expired, errors, refunds), grey (no plan, frozen). No teal.
- Icons: the app's Solar set, linear when inactive and bold-duotone when active or selected.
- Phone frame: 390 × 844 (tablet 820 × 1180, desktop 1440 × 900). Per CLAUDE.md, verify with `npm run check` and `npm run build` only. Don't run e2e, screenshot or visual tests unless the owner asks for that run. Visual review against these screenshots is done by the designer on the dev preview after each pull request.
- Arabic: logical properties, mirrored chevrons, Arabic-Indic digits (ar-EG), phone numbers and Latin names isolated with <bdi>.
- Work on the design branch, pull before every push, never force-push. Front-end goes to dev first (per CLAUDE.md), never straight to main; the owner says “ship it” before dev is merged to main.

## Coverage
| In the code | Screens |
|---|---|
| / Desk (FrontDeskHome) | A1 A1b A2 A2b A3 A4 A5 · T1 · P1 · O1 |
| Quick check-in from search | A2 |
| ConfirmCheckInSheet (all states, renew path, plan list, 60-second block) | B1 B1d B2 B3 B3b B3c B3d B4 B5 B5n B6 B7 B9 · T5 · P7 · O4 |
| /checkin page | B8 |
| DropIn (class / walk-in / new person / who picker / plan running / full class / waitlist / done / empty) | C1–C9, C3b |
| Invitations | D1–D5 |
| Renew plan picker | E1 → I3 |
| CreateClientSheet + PartnerPicker | F1 F1e F2 F2b F2c F3 F5 |
| ClassRosterSheet / ClassRoster (incl. full + waitlist) | G1 G2 G3 · T4 · P5 |
| /members list, filters, locations, empty, loading | H1–H6, H1b · T2 · P3 · O2 |
| ClientTable + profile panel | P3 · P2 |
| ClientSheet view + More options | I1 I2 I3x |
| ClientSheet modes: sell-plan, renew-package, assign, invite, refund, location, success | I3–I9, I7e |
| /members/:id ClientProfileView (active, ending, expired, none, history, bookings, condensed, errors) | J1–J9 · T3 · P4 · O3 |
| /bookings (today, earlier, ahead, week, empty, split, full classes) | K1 K1b K2 K3 K4 · T4 · P5 |
| ClassCalendarScreen / /desk-classes (day, week, month) | L1 L2 L3 |
| /activity Feed, Logs, filter chip, empty | M1–M4 · T6 · P6 |
| /account, /account/profile, /account/password | N1 N1b N2 N3 |
| Bottom navbar (4 tabs) / desktop sidebar | every phone tab screen · P1–P7 |
| Desktop side sheet for every sheet | P7 |

## Tokens
- b50: `#F3F1FF`
- b100: `#E7E3FF`
- b200: `#CFC7FF`
- b300: `#A99BFF`
- b500 accent: `#5A41FF`
- b600: `#4A31E6`
- b700: `#3B25BF`
- n0 card: `#FFFFFF`
- n50: `#FBFAF7`
- n100 canvas: `#F3F2EE`
- n150 divider / track: `#ECEBE5`
- n200: `#E3E1DA`
- n500 placeholder: `#8E8A99`
- n600 ink 2: `#6C687A`
- n900 ink: `#1A1726`
- ok: `#177A4B`
- ok bg: `#D8EFE0`
- bad: `#B42F28`
- bad bg: `#F8DEDB`

## Components
- **Large title**: Urbanist 30/800, line-height 1.1, −0.01em, left aligned. Top-level tabs have only this, no centred nav title.
- **Section header**: 18/700 title + 13.5/700 violet #4A31E6 text link on the right. No outlined pill links.
- **Day / section label**: Space Mono 10.5, letter-spacing .08em, uppercase, #6C687A, padding 6 4 0. Arabic: Readex Pro 600, no tracking.
- **Group list**: White, radius 20, overflow hidden. Rows: padding 12 14, gap 12, min-height 56, divider 1 px #ECEBE5. Chevron 16 px #8E8A99.
- **Card**: White, radius 20, padding 14 16, gap 10. No border, no shadow.
- **Icon tile**: 36 × 36, radius 12 (30 × 30 r10 in history). Default #F3F1FF / #4A31E6; check-in green; refund red; class #E7E3FF / #3B25BF; wallet & points #ECEBE5 / ink.
- **Status badge**: Urbanist 11/700, padding 4 8, radius 999, 6 px dot in currentColor, gap 5, sentence case. Active #D8EFE0/#177A4B, Ending soon #F6E7C4/#946200, PT only #F3F1FF/#4A31E6, Expired #F8DEDB/#B42F28, No plan / Frozen #ECEBE5.
- **Class tag**: Now = green, Next = violet #E7E3FF/#3B25BF, Done = #ECEBE5/#6C687A. 11/700, padding 4 8, no dot.
- **Segmented**: Track #ECEBE5, radius 999, padding 3, gap 2. Option 13.5/600 #6C687A, padding 8 6; selected white, ink, shadow 0 1 3 rgba(26,23,38,.12). Full width.
- **Filter chips**: One row that scrolls sideways, never wraps; bleeds to screen edges. Chip h36, padding 0 14, radius 999, white, 13.5/600; count after a space in #6C687A. Selected #1A1726 / white, count 70% white.
- **Search field**: h46, radius 999, white, padding 0 6 0 16, search icon 20, 16 px text (no iOS zoom), placeholder #8E8A99. On the sky: h50, glass rgba(255,255,255,.22) blur 14, white Scan button 38 round.
- **Buttons**: Primary h54 radius 999 #5A41FF white 16/700, shadow 0 10 24 −10 rgba(90,65,255,.6); disabled #CFC7FF no shadow. Secondary h50 white (on canvas) or #ECEBE5 (on white). Quiet h44 transparent violet text. Danger #B42F28. Small h38 14/700 padding 0 16 (soft: #F3F1FF / #4A31E6).
- **Field**: Label 13/600 #6C687A, padding 0 4, gap 6. Input h52, radius 16, white, padding 0 16, 16 px. Focus ring 2 px #5A41FF. Select has a 18 px chevron. Suffix (EGP) 14/600 #6C687A.
- **Banners**: Error #F8DEDB / #B42F28, info #F3F1FF / #3B25BF, success #D8EFE0 / #177A4B. Radius 14, padding 11 14, 13.5/600, 18 px icon.
- **Payment tiles**: Grid 4 (3 without wallet), gap 8. Tile h72 radius 16 white, icon 24 + 13/700. Selected #5A41FF / white, icon bold-duotone.
- **Plan ring**: 46 px, r18 stroke 5, track #ECEBE5, arc #5A41FF (amber #D99A0B when ending soon) round cap from 12 o'clock; centre number 12/700 (10.5 for 3 digits). Expired / none: empty ring with –.
- **Bottom sheet**: Dim rgba(26,23,38,.4). Panel canvas #F3F2EE, radius 32 32 0 0, padding 10 16 34, gap 14, shadow 0 −10 40 −10 rgba(26,23,38,.3). Grabber 40 × 5 #E3E1DA. Hugs content; max height = screen − 56. No border. Desktop: 440 px side sheet from the inline-end edge with ✕.
- **Sheet header**: Avatar 48 (or back arrow 32) + title 20/800 + badge or 13.5 sub, and a 32 px ✕ on the end (#ECEBE5 circle). No Cancel button anywhere.
- **Reason card**: White, radius 20, padding 14 16: 36 px icon tile + 15.5/700 statement (“Her 10-Class Bundle is used up”) + 13.5 detail. Neutral, never red, for normal business states.
- **Recommended option**: White card radius 22, padding 16: small violet tag (“Same as last time”), 17/700 title, 13.5 detail, full-width primary button that states the price.
- **Option list**: Label 13/700 #6C687A (“Other ways in”), then a group list of 60 px rows: icon tile, 15/700 title + 12.5 detail, chevron. Radio variant: 24 px ring, selected = 7 px violet ring, price on the end.
- **Who row**: White radius 18, padding 12 14, min 64: avatar or icon tile, small 12.5 label “Who’s it for?” over 16/700 name (placeholder #8E8A99), “Change” + chevron.
- **Class meter**: One 8 px segment per class/session, gap 3, radius 3: left = #5A41FF, the one this visit uses = #CFC7FF, used = #ECEBE5.
- **Nudge**: Amber #F6E7C4 card radius 18, padding 12 14, #946200 14.5/700 line + 12.5 sub, small violet primary button on the end.
- **Attendance circle**: 34 px; empty = 2 px #E3E1DA ring; here = solid green with white check; no-show = #F8DEDB with red ✕. Unpaid tag: #F8DEDB / #B42F28 11/700.
- **Tall primary**: 60 px variant with a two-line label: action 16/700 + consequence 12/600 at 85% (“Uses 1 class”).
- **Success state**: 76 px green circle with 40 px bold check, title 20/800, sub 14 #6C687A, padding 34 10 26. Auto-closes after ~1.2 s.
- **Empty state**: Icon tile 48 r16 #F3F1FF/#4A31E6, title 16/700, body 13.5 #6C687A max 290 px, optional small soft button. Inside a white group.
- **Skeleton**: #ECEBE5 → #F7F6F2 shimmer, radius 8. Never a full-screen spinner.
- **Navbar (phone)**: Centred glass pill h64 r32, rgba(251,250,247,.55) blur 28 saturate 1.8, shadow 0 14 34 rgba(26,23,38,.18), padding 0 7, gap 4, 26 px from bottom. Tabs 48 round; active rgba(90,65,255,.12) + #5A41FF bold-duotone 24. Fade 130 px above it. Content bottom padding 132.
- **Sky (Desk, profile)**: radial-gradient(130% 60% at 85% 0%, #7B62FF, transparent 65%) + linear 180deg #5A41FF 0 → #7F68FF 42% → #B9ADFF 76% → #F3F2EE 100%, so it melts into the canvas with no seam. Inactive client: muted #5B5470 → #7E7792 → #B8B3C4 → #F3F2EE. Padding 56 16 20, gap 14.
- **Desktop shell**: Sidebar 250 px #FBFAF7, padding 24 16; items h44 radius 999 15.5/500, active rgba(90,65,255,.1) #5A41FF 700. Page title 30/800, header padding 28 32 0. Table: white radius 22, rows min 56 padding 0 20, header Space Mono 10.5 uppercase; selected row #F3F1FF + 3 px start bar.

## Desk
Home tab. Find a client, check in, walk-in, new client, today's number, quick sales, today's classes, what needs chasing, latest activity.

### A1 · Desk · default
![A1](shots/A1.png)

Order on phone: sky (greeting, search as the hero, today's number, one row of 4 actions), Today's classes, Needs attention (only when there is something), Recent activity (5 latest). Avatar opens Account. The number and both chips open Activity filtered to that set. Was 6 competing entry points (search + Walk-in + New client + Drop-in pass + Guest invitation + Renew plan); Walk-in and Drop-in pass opened the same sheet, so they are one "Drop-in" action now (white = most used).

### A2 · Desk · searching
![A2](shots/A2.png)

Typing shows up to 6 matches under the field. Status good / ending / PT → "Check in" (one tap; turns into ✓ Done with the sessions-left note). Expired, no plan, frozen or no sessions → "Options" opens the Check-in sheet. The ✕ in the field clears it. A failed quick check-in shows the error banner under that row.

### A2b · Desk · search, already in today
![A2b](shots/A2b.png)

The one-tap Check in in search is where accidental doubles happen (Farida, 8:44 and 8:53 PM). If the client already checked in today, the row says when and by whom and the button turns into a quiet “Again” (it still works: every real visit counts).

### A3 · Desk · no match
![A3](shots/A3.png)

"+ New client" opens the New client sheet.

### A4 · Desk · quiet day
![A4](shots/A4.png)

Needs attention is hidden when nothing is ending or expired. "Find a client" focuses the search field.

### A5 · Desk · loading
![A5](shots/A5.png)

The shell, sky, search and buttons paint at once; numbers show – and lists show skeleton rows. No full-screen spinner.

### A1b · Desk · full scroll
![A1b](shots/A1b.png)

Full length of the default Desk. Bottom padding 132 px keeps the last row clear of the navbar.


## Check-in
One sheet for every check-in, whatever the plan state. Sells what's missing right there.

### B1 · Ready to check in
![B1](shots/B1.png)

One decision, one button. The header says who; the card says why they can come in; the button names the person so the desk never checks in the wrong client. Close with ✕, swipe down or tap outside — no Cancel button competing with the action.

### B1d · Ready · already in today
![B1d](shots/B1d.png)

New guard (decision 13): if this client already checked in today, say when and by whom before a second check-in. Prevents the accidental double check-ins seen in the data (Farida, 8:44 and 8:53 PM). Every visit still counts if it's real.

### B2 · Ready · class bundle
![B2](shots/B2.png)

The cost of the visit is shown, not described: the lighter segment is the class this check-in uses. Same pattern for PT-only clients (sessions).

### B3 · Can't check in · used up
![B3](shots/B3.png)

Was: red error box, the same fact three times, four stacked buttons and Cancel. Now: a calm reason (it's a normal sale moment, not an error), one recommended path pre-filled with the plan they had and its price, and the other ways in as a quiet list. PT packages live inside “Choose another plan” — at the counter they're rare.

### B3b · Renew · pay
![B3b](shots/B3b.png)

Second step inside the same sheet (back arrow, not a new sheet). Wallet shows because the member is known. The button repeats amount and method so the desk reads them before charging.

### B3c · Renewed → check in
![B3c](shots/B3c.png)

The sale doesn't dump the desk back at the start: the next obvious step is offered at once. Blocked → checked in takes 3 taps (Renew · Charge · Check in), down from 6+ today.

### B3d · Choose another plan
![B3d](shots/B3d.png)

All plans visible as a list with prices instead of a dropdown, so the desk can read options out to the client. PT package tab adds the coach choice. Continue → the same pay step (B3b). Shared plans add the partner step.

### B4 · Can't check in · frozen
![B4](shots/B4.png)

Only one real option, so only one button.

### B5 · Can't check in · plan ended
![B5](shots/B5.png)

Same pattern as B3. The recommendation is always their last plan at today's catalog price.

### B5n · Can't check in · no plan yet
![B5n](shots/B5n.png)

No history to recommend from, so the primary is the plan list (B3d).

### B6 · Checked in
![B6](shots/B6.png)

Spring check, closes itself after ~1.2 s. Plans without counts show only the name.

### B7 · Check-in failed
![B7](shots/B7.png)

The button becomes Try again; the error says what to do.

### B9 · Just checked in (within a minute)
![B9](shots/B9.png)

The server refuses a second check-in within 60 seconds (code just_checked_in). That's a double tap, not an error: show it calmly with who did it, and one quiet Done.

### B8 · Check-in page (from Activity empty state)
![B8](shots/B8.png)

Route /checkin. Reached from the Activity empty state ("Check someone in"). Pushed screen: back chevron + title. Picking a client opens the Check-in sheet.


## Drop-in
Class drop-in or walk-in, always recorded against a member.

### C1 · Drop-in · class
![C1](shots/C1.png)

One sheet for every pay-per-visit: Desk “Drop-in”, Check-in “Drop-in for today”, profile and roster. Order is Who → What → Pay. Opens on Class when a class starts within the next hour, otherwise on Walk-in (decision 14). The nearest upcoming class is preselected; wallet shows only when a member is chosen.

### C2 · Drop-in · nobody chosen
![C2](shots/C2.png)

Was: a member card with “Not linked” plus Link member / New member buttons fighting the main button. Now: one “Who’s it for?” row that opens the picker. Disabled button says why.

### C3 · Walk-in · new person
![C3](shots/C3.png)

Every walk-in is recorded against a member: an existing one or a new person (name, phone, email). The sheet scrolls; the button stays pinned at the bottom.

### C3b · Walk-in · member
![C3b](shots/C3b.png)

Walk-in for a known member: just what it's for and the price.

### C4 · Who's it for?
![C4](shots/C4.png)

Search first, one pinned “New person” row (switches to Walk-in with the new-person fields). The full New client flow stays on Desk; it doesn't belong inside a drop-in.

### C5 · Plan still running
![C5](shots/C5.png)

Was: “Charge a drop-in anyway?” with Yes as the primary — steering the desk toward charging someone who has already paid. Now the honest default is primary (check in on the plan) and charging stays possible as the quiet option.

### C6 · Drop-in recorded
![C6](shots/C6.png)

New person: “Karim Lotfy · app invite sent · Open gym · 150 EGP”. Closes itself.

### C7 · No classes this week
![C7](shots/C7.png)

The empty state offers the way forward instead of explaining who schedules classes.

### C8 · Drop-in · class is full
![C8](shots/C8.png)

Choosing a full class doesn't fail at Charge: the sheet says so right away and offers the waitlist first, another class second, and the desk override last. Joining the waitlist takes no payment; a pay-per-class member pays at the desk if promoted.

### C9 · Added to waitlist
![C9](shots/C9.png)

No charge yet. Closes itself.


## Guest invitation
Uses a guest pass from a member's plan.

### D1 · Guest invitation · choose member
![D1](shots/D1.png)

Only members whose plan still has guest passes are listed.

### D2 · Guest invitation · details
![D2](shots/D2.png)

Visit date uses the native date picker, minimum today.

### D3 · Guest invitation · none left
![D3](shots/D3.png)



### D4 · Guest invitation · nobody has passes
![D4](shots/D4.png)



### D5 · Guest invitation · recorded
![D5](shots/D5.png)




## Renew plan
Pick a client, then Choose a plan (I3).

### E1 · Renew plan · pick client
![E1](shots/E1.png)

Desk quick action. Picking a client opens Choose a plan (I3) for them, with their last plan preselected.


## New client
Four steps: details → plan → payment → review. Creates the client, sells, sends the app invite.

### F1 · New client · 1 who
![F1](shots/F1.png)

Was 4 steps with a Back/Cancel button under every Next. Now 3 steps (payment joins the review), back arrow in the header, ✕ to close. Opened from Desk “New client”, Clients “New client”, or /members?new=1.

### F1e · New client · email taken
![F1e](shots/F1e.png)

Checked as they type: “Enter a full email, like name@mail.com.” or who already has it.

### F2 · New client · 2 plan
![F2](shots/F2.png)

Plans as a list with prices, readable to the client across the desk. Empty: “Nothing on sale yet — the department head adds plans in Catalog.”

### F2b · New client · shared plan
![F2b](shots/F2b.png)

Shared bundles ask for the other seat(s) right under the chosen plan: search an existing client or add a new one (name, phone, email).

### F2c · New client · PT package
![F2c](shots/F2c.png)

PT needs a coach. No coaches yet: “The department head invites coaches first.”

### F3 · New client · 3 review & pay
![F3](shots/F3.png)

One look at everything, pick how they pay, one button that says exactly what will happen. A new client has no wallet yet.

### F5 · New client · done
![F5](shots/F5.png)

Most new clients sign up to train now, so check-in is offered straight away.


## Class roster
Attendance and at-desk payment for one class.

### G1 · Class roster
![G1](shots/G1.png)

Was: Arrived / No-show / Collect buttons on every row — a wall of 15+ buttons. Now one tap on the circle marks someone here (tap again to undo); money owed shows as a red “unpaid” tag with Collect next to it. No-show is set from the row's long-press menu, or for everyone left in one go with the button at the bottom (shown once the class has started). Rows dim while saving.

### G2 · Class roster · nobody booked
![G2](shots/G2.png)

The empty state's button opens Drop-in with this class chosen.

### G3 · Class roster · full, with waitlist
![G3](shots/G3.png)

Capacity shows in the header. The waitlist sits under the roster in joining order. Auto-promotion stops 60 minutes before the start; from then on the desk uses “Book anyway”, which books over capacity (flagged in the booking). A promoted pay-per-class member appears as unpaid and is collected as usual.


## Clients
Clients tab: search, filters, list.

### H1 · Clients · all
![H1](shots/H1.png)

One grouped list. Row: ring (number = days / classes / sessions left; ring fill = share of plan left; – when none), name + status badge, then "plan · detail". Tap a row → client sheet (I1). Chips scroll sideways in one row and never wrap; the choice is remembered. Desk links open it pre-filtered (?filter=soon / expired).

### H1b · Clients · full scroll
![H1b](shots/H1b.png)



### H2 · Clients · ending soon
![H2](shots/H2.png)

Ending soon = group plan within 7 days, a bundle with 2 or fewer classes, or PT with 2 or fewer sessions.

### H3 · Clients · two locations
![H3](shots/H3.png)

Only for businesses with 2+ locations: a location switcher ("Working at") sits under the title and filters the list. Clients with no home location show "No location".

### H4 · Clients · no match
![H4](shots/H4.png)



### H5 · Clients · first client
![H5](shots/H5.png)

Chips are hidden when there are no clients.

### H6 · Clients · loading
![H6](shots/H6.png)




## Client sheet
Phone: tapping a client. All client actions live here.

### I1 · Client sheet · active
![I1](shots/I1.png)

Was: Check in + Sell PT side by side, a View profile button in the header, then a More options toggle hiding coach, location, invite and refund. Now: one primary action decided by the plan, then every other action as one scannable list (no hidden toggle), refund separated at the bottom in red, profile as the last row. Rows follow the code's rules (no coach change while PT is active; location row only with 2+ locations).

### I2 · Client sheet · ending soon
![I2](shots/I2.png)

They came to train, so Check in stays primary; the renewal is offered as a clear secondary nudge with its own button, not a second competing primary. WhatsApp opens wa.me with the prefilled renewal message.

### I3x · Client sheet · expired
![I3x](shots/I3x.png)

Not active → the recommended renewal (their last plan, today's price) is the primary, exactly like the check-in sheet.

### I3 · Choose a plan
![I3](shots/I3.png)

Plans as a readable list with prices (their last plan preselected) instead of a dropdown; payment on the same step; the button states amount and method. Shared plans add the partner picker (see F2b).

### I4 · Choose package
![I4](shots/I4.png)



### I5 · Assign a coach
![I5](shots/I5.png)



### I6 · Invite to app
![I6](shots/I6.png)

Title reads "Re-invite to app" in the menu when they already have an email.

### I7 · Issue a refund
![I7](shots/I7.png)

Refund is red. "Cash / card" note: "You hand back cash or card outside Bizqwik — this just records the amount."

### I7e · Issue a refund · over the limit
![I7e](shots/I7e.png)

Amount above what's refundable turns the limit line red and disables the button.

### I8 · Set location
![I8](shots/I8.png)

Multi-location businesses only.

### I9 · Client sheet · done
![I9](shots/I9.png)

Same success pattern for: Plan started · Package sold · Coach assigned · Location saved · Invitation sent · Refunded to wallet / Refund recorded.


## Client profile
Full client page /members/:id.

### J1 · Profile · active
![J1](shots/J1.png)

Route /members/:id (pushed; back chevron). ••• top-right opens More actions (J7). Main action follows the plan: Check in (running) / Renew (ended or ending) / Sell a plan (never had one). "Sell PT" only without active PT. Call only with a phone. Details come from the last sale in the activity log; rows without data are hidden. Member since, visits this month, last visit and points (with their money value) come from the new client fields in the backend spec, section 1.

### J2 · Profile · ending soon
![J2](shots/J2.png)

Ending but still running: Renew is the main action and Check in stays next to it. With three actions already, Sell PT moves into More actions.

### J3 · Profile · expired
![J3](shots/J3.png)

Not active → the sky turns muted grey-violet and the bar is empty. Renew on a past plan opens the client sheet with More options open; with no past plan it opens Choose a plan.

### J4 · Profile · no plan
![J4](shots/J4.png)



### J5 · Profile · history (scrolled)
![J5](shots/J5.png)

Scrolling past the sky condenses the header: back, avatar, name, plan line and the main action. Points earned within 2 minutes of a check-in or sale are shown as "+N pts" on that row instead of their own row.

### J6 · Profile · bookings
![J6](shots/J6.png)



### J7 · Profile · More actions
![J7](shots/J7.png)

The same action list as the client sheet, minus what's already on the profile (check in, renew, call). Refund sits apart in red. Close with ✕ or swipe; no Cancel button.

### J8 · Profile · history couldn't load
![J8](shots/J8.png)



### J9 · Profile · history empty
![J9](shots/J9.png)

Bookings empty: "No bookings yet / Class bookings show up here."


## Bookings
Bookings tab.

### K1 · Bookings · today
![K1](shots/K1.png)

Tap a class → Class roster sheet (G1, or G3 when full). Booked count shows against capacity (“9 of 14”); classes without a capacity show just the count. A full class gets an amber Full tag (it replaces Next) and how many are waiting. Now = started within its hour; Next = the first one still ahead. Classes already over today fold under "Show earlier today (N)". Multi-location businesses get the location switcher above the tabs. "N pay per class" counts drop-in seats.

### K1b · Bookings · earlier shown
![K1b](shots/K1b.png)



### K2 · Bookings · nothing left today
![K2](shots/K2.png)

When today has nothing ahead, the next day with classes is shown under the note.

### K3 · Bookings · this week
![K3](shots/K3.png)

Week runs Saturday → Friday for the business, but "This week" lists the next 7 days from today.

### K4 · Bookings · empty range
![K4](shots/K4.png)

Today with nothing at all: "Nothing booked for the rest of today".


## Full calendar
Full-screen day / week / month.

### L1 · Calendar · day
![L1](shots/L1.png)

Full-screen layer opened from Bookings "Open full calendar" (and /desk-classes). Phone opens on Day. Prev / next step by the view's unit; Today jumps back. Violet line = now. Past classes grey, the running one filled violet, upcoming tinted. Tap a class → roster sheet. Esc / ✕ closes.

### L2 · Calendar · month
![L2](shots/L2.png)

Weeks start Saturday. Up to 2 class chips per day, then "+N more". Tap a day → Day view; tap a chip → roster. Today's date is a violet circle.

### L3 · Calendar · week
![L3](shots/L3.png)

Week = Saturday to Friday. Tap a day header → Day view. Narrow columns show the class title only.


## Activity
Activity tab: feed and logs.

### M1 · Activity · feed
![M1](shots/M1.png)

One large title (no second centred title). Day groups; plain sentences; points that came with a sale show in its line with their money value (“earned 21,000 pts (42 EGP)”); amounts in ink, refunds in red with a minus. A points entry within 2 minutes of the same member's check-in or sale is shown as "+N pts" on that row. Latest 300 events.

### M2 · Activity · logs
![M2](shots/M2.png)

Every event, one line each, with a plain event name (never the raw key like check_in). Mapping in the copy table.

### M3 · Activity · filtered from Desk
![M3](shots/M3.png)

Desk's number and chips open Activity with a filter: Checked in today / Drop-ins today / In the last 2 hours. The dark chip clears it.

### M4 · Activity · empty
![M4](shots/M4.png)

"Check someone in" opens the Check-in page (B8). Filtered and empty: "Nothing matches that yet / It will appear here as it happens."


## Account
Account, settings, password.

### N1 · Account
![N1](shots/N1.png)

Opened from the avatar on Desk (phone) or the account row in the sidebar (desktop). Pushed screen, no tab bar. Language switches the whole app to Arabic (RTL) instantly.

### N1b · Account · notifications unavailable
![N1b](shots/N1b.png)

On iOS older than 16.4: "Notifications need iOS/iPadOS 16.4 or later — update to enable this."

### N2 · Account settings
![N2](shots/N2.png)

Save is disabled until the name changes; "Saved" confirmation after. Photo upload shows "Uploading…".

### N3 · Change password
![N3](shots/N3.png)

Errors appear in the red banner above the button (wrong current password, mismatch, too short).


## Arabic (RTL)
Mirrored layout samples. Every screen above must work the same way in Arabic.

### O1 · Desk · Arabic
![O1](shots/O1.png)

Readex Pro; layout mirrors with logical properties; chevrons and back arrows flip; numbers use Arabic-Indic digits (ar-EG) but are never mirrored; Latin class names are isolated with <bdi>.

### O2 · Clients · Arabic
![O2](shots/O2.png)

Chips scroll from the right edge. Arabic labels run ~25% wider: badges never truncate; the plan line wraps to two lines if needed.

### O3 · Client profile · Arabic
![O3](shots/O3.png)

The phone number stays left-to-right inside the RTL layout.

### O4 · Check-in sheet · Arabic
![O4](shots/O4.png)

Eyebrows in Arabic use Readex Pro 600 with no letter-spacing or uppercase.


## Tablet (768–1023)
Phone navigation, two-column content, centred sheets.

### T1 · Desk · tablet
![T1](shots/T1.png)

Tablets in portrait (768–1023 px) keep the phone's navigation (floating tab bar, bottom sheets) but use the width: the sky spans the screen and the content splits into two columns (classes 1.25fr | attention + recent 1fr). Landscape at 1024+ switches to the desktop layout.

### T2 · Clients · tablet
![T2](shots/T2.png)

Same list as the phone, full width; all five filter chips fit on one line. Tapping a client opens the client sheet as a centred sheet (T5 pattern).

### T3 · Client profile · tablet
![T3](shots/T3.png)

Plan and numbers on the left, the Overview / History / Bookings tabs on the right (History shown). On tablet the Overview tab is redundant with the left column, so it opens on History.

### T4 · Bookings · tablet split
![T4](shots/T4.png)

Like desktop: the roster of the selected class sits beside the list, so attendance and payments are handled without opening a sheet.

### T5 · Sheet on tablet
![T5](shots/T5.png)

Every bottom sheet on tablet is the phone sheet, centred, 560 px wide, same content, ✕ and swipe to close.

### T6 · Activity · tablet
![T6](shots/T6.png)

Feed rows simply get wider; the day groups and amounts stay as on the phone.


## Desktop (≥1024)
Sidebar shell, tables and side panels.

### P1 · Desk · desktop
![P1](shots/P1.png)

Layout swaps at 1024 px: 250 px sidebar (wordmark, FRONT DESK, 4 items, account row). Sky spans the content; classes left (1.55fr), attention + recent on the right (1fr).

### P3 · Clients · desktop table
![P3](shots/P3.png)

Columns: Client, Phone, Plan, Status, Ends / left (with plan-left bar), Coach (hidden for solo / no coaches), Check in. Click a row → profile panel (P2). Search width 320; chips never wrap.

### P2 · Clients · profile panel
![P2](shots/P2.png)

Panel 430 px; the table drops Phone and the action column. Selected row: violet tint + 3 px start-edge bar. Esc or ✕ closes; "Open full profile" → P4. On desktop, sheets open as a 440 px side sheet from the right.

### P4 · Client profile · desktop page
![P4](shots/P4.png)

Route /members/:id on desktop. Plan on the left (420 px), tabs on the right.

### P5 · Bookings · desktop split
![P5](shots/P5.png)

Wide screens show the roster beside the list (first upcoming class selected by default). Empty panel: "No class to show / Pick a class from the list to see who's booked."

### P6 · Activity · desktop
![P6](shots/P6.png)

Logs on desktop: When · Event (plain name) · Member · By · Amount.

### P7 · Sheet on desktop (side sheet)
![P7](shots/P7.png)

Every phone bottom sheet opens on desktop as a 440 px side sheet from the inline-end edge, same content and buttons, with ✕ top corner. Esc closes.


## Status labels
- Running plan: **Active** (ok)
- Bundle / PT with N left (>2): **8 left** (ok)
- Ends within 7 days: **Ends in 5 days · Ends tomorrow · Ends today** (soon)
- Bundle with ≤2 left: **2 left** (soon)
- PT only: **PT only · 12 left** (pt)
- Frozen: **Frozen** (frz)
- Bundle used up, no PT: **No sessions** (bad)
- Past plan or package: **Expired** (bad)
- Never had one: **No plan** (none)

## Activity event names
| Key | Logs | Feed |
|---|---|---|
| `check_in` | Check-in | {name} checked in |
| `points_earned` | Points earned | {name} earned N points |
| `sale_plan` | Plan sale | {name} bought {plan} |
| `sale_membership` | Membership sale | {name} started a membership |
| `sale_package` | Package sale | {name} bought a package |
| `sale_dropin` | Drop-in sale | {name} paid for a drop-in — {what} |
| `class_booked` | Class booked | {name} booked {class} (on their plan / paid from wallet) |
| `class_cancelled` | Booking cancelled | {name} cancelled a class booking |
| `class_cancelled_by_staff` | Class cancelled | Class cancelled — {class} |
| `class_collected` | Paid at desk | {name} paid for a class at the desk |
| `class_series_created` | Class added | New class added — {class} |
| `class_series_ended` | Class ended | Class ended — {class} |
| `refund_desk` | Desk refund | {name} was refunded at the desk |
| `wallet_refund` | Refund to wallet | {name} was refunded to wallet |
| `wallet_credit` | Wallet credit | {name}'s wallet was credited |
| `wallet_reward` | Points to wallet | {name} redeemed points for wallet credit |
| `wallet_compensation` | Compensation | {name} was compensated to wallet |
| `wallet_expired` | Credit expired | {name}'s wallet credit expired |
| `anything else` | Other event | {name} — readable words, never the raw key |

## Token changes
| Token | Was | Becomes | For |
|---|---|---|---|
| `radius-card` | 28px | 20px | Cards, list groups, plan cards |
| `radius-sheet` | 40px | 32px | Top corners of sheets |
| `radius-item` | 20px | 16px | Fields, payment tiles, inner tiles |
| `radius-chip` | 8px | 999px | Chips, badges, tags are pills |
| `radius-button` | 24px | 999px | All buttons are pills |
| `radius-bar` | 4px | 999px | Progress bars |
| `radius-panel (new)` | — | 22px | Desktop cards, tables, side panels |
| `primitive.color.amber.500 (new)` | — | #D99A0B | Amber fill for rings and bars |
| `color-bg-fill-warning-strong (new)` | — | {amber.500} | Ending-soon ring arc and bar fill |
| `shadow-cta (new)` | — | 0 10px 24px −10px rgba(90,65,255,.6) | Primary button |
| `text-label` | 11 / 700 mono, uppercase | 13 / 600 Urbanist, sentence case | Field labels and card labels |
| `text-section-label (new)` | — | 10.5 / 400 Space Mono, uppercase, .08em | Day headers, sheet eyebrows, table headers only |
| `text-meta` | 13 / 400 mono | 13 / 500 Urbanist, tabular figures | Meta lines and numbers |
| `size-control` | 48px | 52px | Text fields and selects |
| `size-button (new)` | — | 54px / 50px secondary / 60px tall | Primary, secondary and two-line buttons |
| `size-control-sm` | 36px | 38px | Small buttons |
| `size-sheet-mid (new)` | — | 560px | Centred sheet on tablet |
| `size-sheet-side (new)` | — | 440px | Side sheet on desktop |

## DESIGN_SYSTEM.md rules to rewrite
- **Text styles**: Label becomes Urbanist 13/600 sentence case; add Section label (Space Mono 10.5 uppercase) for day headers, sheet eyebrows and table headers only; Meta becomes Urbanist 13/500 tabular. Monospace appears nowhere else (no tabs, badges, tags, times or field labels).
- **Colour**: Violet is the brand accent only. Statuses use success (green), warning (amber) and danger (red); “ending soon” is always warning, never accent.
- **Corner radius**: Replace the radius table with the values above: cards 20, sheets 32, items 16, desktop panels 22, buttons / chips / bars full pill.
- **Card**: “no stroke, radius 28” becomes “no stroke, radius 20 (22 on desktop panels)”.
- **Sheets**: Bottom sheet on phone; centred 560 px sheet on tablet; 440 px side sheet on desktop for every sheet. Heading has ✕ (and a back arrow on inner steps). No Cancel buttons. One primary action; alternatives as an option list.
- **Disabled buttons**: Replace “say why only when it isn't obvious” with “always show the first unmet rule under a disabled button”.
- **Buttons**: Pills. Primary 54 px violet with shadow-cta; secondary 50 px white on canvas or n150 on white; quiet; danger red; small 38 px; tall 60 px with a consequence line. Buttons state amount and method when they charge.
- **Chips**: One row that scrolls and never wraps; selected = ink fill with white text; count after the label in secondary text.
- **Status badge**: Sentence case (Active, Ends in 5 days, PT only · 12 left, Frozen, Expired, No plan), dot in currentColor, tones as in Colour.
- **Layouts**: Add a tablet pattern for 768–1023 px: phone navigation (floating tab bar, sheets), two-column content, sky full width. Desktop stays at 1024+.
- **Screen patterns**: Add: one primary per sheet; outcome-first sheet headers; normal business states (no sessions, frozen) use a neutral reason card, red is for errors and refunds; recommend from data (last plan); after a sale, offer the next step.

## New master components
- **ReasonCard** (design-system): Icon tile + statement + detail; neutral. B1, B3, B4, B5, B9, C8
- **RecommendedOption** (shared): Tag + title + detail + primary button with price. B3, B5, I3x, C8
- **OptionList / OptionRow** (design-system): Labelled group of action rows or radio rows with price. B3, B3d, F2, I3
- **PickerRow** (design-system): “Who's it for?” label over value, Change + chevron. C1–C3b
- **UsageMeter** (design-system): Segmented sessions meter with the one this visit uses. B2
- **Nudge** (design-system): Amber prompt card with a small button. I2
- **MiniStats** (design-system): Three small figures (visits, last visit, points + value). J1–J3, T3, P4
- **AttendanceToggle** (shared/classes): Here / not here circle with undo; no-show state. G1, G3
- **WaitlistRow** (shared/classes): Position, member, joined time, Book anyway. G3, T4
- **Button: tall + sub** (extend Button): Two-line primary (“Check in Omar / Uses 1 class”). B2, B3c, F5
- **SheetHeading: close + back** (extend SheetHeading): ✕ always, back arrow on inner steps; avatar variant
- **Chip: removable** (extend Chip): Dark filter chip with ✕. M3

## Backend dependencies
- Profile numbers: member since, visits, last visit, points + value: J1–J4 · T3 · P4 → §1 client details
- Profile History, Paid / Bought / Sold by: J5 · J8 · J9 · T3 · P4 → §2 per-client history
- Already-in-today warning: A2b · B1d → §1 lastCheckInToday
- 60-second double tap: B9 → §4 check-in response
- Points folded with money value: M1 · J5 · P6 · T6 → §3 points source + value
- Roster undo, bulk no-show: G1 · G3 · T4 · P5 → §5 roster
- “Same as last time” renewal: B3 · B5 · I3x · T5 → §6 renewal
- Capacity, Full, waitlist, Book anyway: A1 · K1 · L1 · G3 · C8 · C9 · T1 · T4 · P1 · P5 → §7 capacity and waitlist

## Remove from today's build
- Monospace on tabs, segmented controls, badges, times, chips or body text.
- Capitalised status labels (ACTIVE, EXPIRED, PT ONLY · 12 LEFT).
- One card per row in Clients, Bookings and Activity: use one group list.
- Filter chips wrapping onto a second line.
- Violet used as a status colour for “ending soon” (it is amber).
- Outlined pill links (“All bookings ›”, “Open full calendar ›”).
- The centred nav title on top-level tabs, and Activity's double title.
- The “Recent member activity” caption beside the Feed / Logs control.
- Separate POINTS rows when they belong to a check-in or sale.
- The ••• button inside the profile's action row (it lives top-right).
- Status badge inside the profile sky's tag row as a white pill (use the badge itself).
- The old ClientSheet opening from profile •••.
- Raw event keys in Logs.
- Mixed 12 h / 24 h times, and numbers without thousands separators (21000).
- Cancel buttons under primary actions in sheets (close with ✕ / swipe / tap outside).
- The client sheet's “More options” toggle.
- Separate Walk-in and Drop-in pass entries on Desk, and the big Walk-in / New client buttons in the sky.
- Red error styling for normal states like “no sessions left”.
- Dropdowns for choosing a plan (use the priced list).
- Per-row Arrived / No-show button pairs in the roster.
- Anything not in these screens: no extra stats, banners or buttons.

## Data flags
- Points are correct, not a bug: Demo Fitness Club earns 10 points per EGP and 500 points = 1 EGP, so 21,000 points on a 2,100 EGP sale is worth 42 EGP. Shown with that value now.
- Double check-ins are allowed by design (every visit counts); only a repeat within 60 seconds is blocked, and only the first check-in of the day earns points. The new warning catches the slips (Farida 8:44 and 8:53 PM).
- “Arrived twice, then no-show” is the audit log recording every tap, not bad data. The backend will stop logging taps that change nothing.
- The profile's History currently matches events by client name from the latest 300 org events, which mixes up same-name clients. Fixed by the per-client history endpoint in BACKEND-CHANGES.md.
- Classes had no capacity field; it's added with the waitlist in BACKEND-CHANGES.md.

## Acceptance
- Each slice arrives as a pull request from front-desk-v2 to dev, with npm run check and npm run build passing.
- No e2e, screenshot or visual test runs unless the owner asks (CLAUDE.md).
- The designer reviews every slice on the dev preview against these screens (phone 390, tablet 820, desktop 1440, Arabic) and sends exact fixes; the owner sees only slices that passed.
- Long names and long plan names: no overflow, badges never cut.
- Fonts load on iPhone Safari: Urbanist, Readex Pro and Space Mono (no Courier).
- Audit in code: no border on cards, sheets, chips or fields; status colours only from success / warning / danger tokens; tabs and chips use radius 999; only Solar icons.
- Token and DESIGN_SYSTEM.md changes land in the same pull request as the components that use them.
- No new behaviour beyond the decisions; existing flows keep working.
- Each pull request lists anything that couldn't match, with the reason.