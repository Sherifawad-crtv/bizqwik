# Front Desk redesign: design handover

Approved design for the Front Desk role (phone, tablet, desktop, Arabic). Read in this order:

1. `HANDOVER.md`: decisions, builder rules, coverage, visual spec, guidelines and token changes, every screen with notes, copy, acceptance.
2. `shots/`: one screenshot per screen ID at 2× (phone 390 × 844, tablet 820 × 1180, desktop 1440 × 900). These are the visual source of truth.
3. `fd.css` + `out/<ID>.html`: the exact CSS values and the markup of each screen (open an `out/` file in a browser to inspect).
4. `BACKEND-CHANGES.md`: the backend work these screens depend on (built separately). The "Backend dependencies" section of `HANDOVER.md` says which screens wait for it.

`index.html` is the same handover as a browsable page.

These are design reference files, not app code: nothing here is imported by the app.
