import { test, expect } from "@playwright/test";
import { applyPnl, pnlByMonth } from "../src/shared/domain/refunds";
import { clientPlans, planDateLabel, planLine } from "../src/shared/domain/clientPlans";
import { deskStatus, planSummary } from "../src/shared/domain/deskStatus";
import { planFacts } from "../src/features/clients/domain/clientFilters";
import { valueColumn } from "../src/features/clients/domain/roster";
import { revenueView } from "../src/features/money/domain/money";
import type { ClientWithPackage, GroupPlan, PackageInstance, RevenueReport } from "../src/shared/types";

// Pure-logic regression tests for the "numbers disagree between screens" bugs. No browser, no network:
// each one fails on the code as it was before the fix and passes after.

const DAY = 86400000;
const NOW = Date.now();
const iso = (offsetDays: number) => new Date(NOW + offsetDays * DAY).toISOString();

const group = (name: string, endsInDays: number, over: Partial<GroupPlan> = {}): GroupPlan => ({
  id: name, clientId: "c", kind: "membership", planTypeId: null, seriesId: null, name, priceAtSale: 1000, payMethod: "cash", creditsTotal: null, creditsRemaining: null,
  invitationsRemaining: 0, startsAt: iso(endsInDays - 90), expiresAt: iso(endsInDays), status: endsInDays > 0 ? "active" : "finished", ...over,
});
const pkg = (endsInDays: number, left: number, over: Partial<PackageInstance> = {}): PackageInstance => ({
  id: "p", clientId: "c", bundleTypeId: "b12", coachId: "k", purchaseDate: iso(endsInDays - 60), expiryDate: iso(endsInDays).slice(0, 10), sessionsIncluded: 12, sessionsRemaining: left,
  priceAtSale: 2400, coachCutAtSale: 0, status: left <= 0 ? "exhausted" : endsInDays >= 0 ? "active" : "expired", createdBy: "u", ...over,
});
const client = (name: string, over: Partial<ClientWithPackage>): ClientWithPackage => ({ id: name, name, age: null, conditions: null, assignedCoachId: null, currentPackage: null, ...over });
const BUNDLES = [{ id: "b12", name: "12 PT Sessions", price: 2400, sessionsIncluded: 12, expiryDays: 60 }];

test("bug 1: Overview profit/payouts are the P&L's (expenses in, settled payouts), not revenue − owed payouts", () => {
  // Dec 2026 as seen on dev: nothing sold, 700 owed to coaches of which 250 settled, rent 7,899.
  const report: RevenueReport = {
    months: [{ month: "2026-12", revenue: 0, payouts: 700, profit: -700 }], history: [{ month: "2026-12", revenue: 0, payouts: 700, profit: -700 }],
    totals: { revenue: 0, payouts: 700, profit: -700 }, byService: [], byType: [], byCoach: [],
    activeSubscribers: { total: 0, groupPlans: 0, ptPackages: 0, byPlanKind: { membership: 0, class_monthly: 0, bundle: 0 } }, walletLiability: 0,
  };
  const pnl = pnlByMonth([{ trend: [{ month: "2026-12", netRevenue: 0, refunds: 0, coachPayouts: 250, otherExpenses: 7899, totalExpenses: 8149, profit: -8149 }] }]);
  const out = applyPnl(report, pnl);
  expect(out.totals.profit).toBe(-8149); // = Accounting's profit
  expect(out.totals.payouts).toBe(250); // = Accounting's "settled only" payouts
  expect(out.totals.owedPayouts).toBe(700); // what is still owed is kept, to be said beside it
  expect(out.totals.otherExpenses).toBe(7899);
});

test("bug 1: the prior-period comparison uses the same profit definition", () => {
  const rows = (p: number) => [0, 1].map((i) => ({ month: `2026-0${i + 1}`, revenue: 1000, payouts: 100, profit: p, otherExpenses: 400 }));
  const view = revenueView({ months: rows(500), history: rows(500), totals: { revenue: 0, payouts: 0, profit: 0 } } as unknown as RevenueReport, 1, true);
  expect(view.previous.profit).toBe(500); // not revenue − payouts (900)
});

test("bug 2: one selector, so the desk and the roster read the same plans", () => {
  const cases = [
    // Ahmed: ended PT bundle (older) + ended group plan (newer): the newer one speaks for him on both screens.
    { c: client("Ahmed", { currentPackage: pkg(-16, 0, { status: "expired", sessionsRemaining: 4 }), lastGroupPlan: group("3-Month Gym Access", -4) }), title: "3-Month Gym Access", tone: "expired" },
    // Hana: PT running + group plan ended: PT is what's running, the lapsed group plan is still mentioned.
    { c: client("Hana", { currentPackage: pkg(30, 12), lastGroupPlan: group("Monthly Gym Access", -50) }), title: "12 PT Sessions", tone: "active" },
    // Hassan: PT all used + group plan ended: both ended; the later end wins.
    { c: client("Hassan", { currentPackage: pkg(-70, 0), lastGroupPlan: group("Morning Yoga - Monthly", -51) }), title: "Morning Yoga - Monthly", tone: "expired" },
  ];
  for (const { c, title, tone } of cases) {
    const desk = planSummary(c, BUNDLES);
    const facts = planFacts(c, NOW);
    expect(desk.title, c.name).toBe(title);
    expect(desk.tone, c.name).toBe(tone);
    expect(facts.state === "active" ? "active" : "expired", c.name).toBe(tone);
    expect(planLine(clientPlans(c, BUNDLES, NOW), NOW), c.name).toContain(title);
    // Both plans are always shown, never just one of them.
    const line = planLine(clientPlans(c, BUNDLES, NOW), NOW);
    expect(line).toContain("PT");
    expect(line.toLowerCase()).toMatch(/gym access|yoga/);
  }
  expect(deskStatus(cases[1].c).label).toBe("PT ONLY · 12 LEFT");
  expect(deskStatus(cases[0].c).label).toBe("EXPIRED");
});

test("bug 3: Value is what was paid (sales − refunds), not the latest PT package's price", () => {
  const omar = client("Omar", { groupPlan: group("Annual Gym Access", 300, { priceAtSale: 6500 }), currentPackage: pkg(20, 5, { priceAtSale: 2400 }), paidTotal: 8900 });
  const withPaid = valueColumn([omar]);
  expect(withPaid.title).toBe("PAID");
  expect(withPaid.of(omar)).toBe(8900);
  // Older server without paidTotal: say plainly it is the list price of what they hold, and include the group plan.
  const legacy = { ...omar, paidTotal: undefined };
  const fallback = valueColumn([legacy]);
  expect(fallback.title).toBe("PLAN PRICE");
  expect(fallback.of(legacy)).toBe(8900);
});

test("bug 4: a plan past its end date is not Active, whatever status the server still stores", () => {
  const stale = client("Client Demo", { groupPlan: group("Annual Gym Access", -3, { status: "active" }) });
  expect(clientPlans(stale, [], NOW).state).toBe("ended");
  expect(deskStatus(stale).label).toBe("EXPIRED");
  expect(planSummary(stale, []).tone).toBe("expired");
  expect(planFacts(stale, NOW).state).toBe("ended");
  // A PT package past its last day, still stored active.
  const stalePt = client("PT", { currentPackage: pkg(-2, 5, { status: "active" }) });
  expect(clientPlans(stalePt, [], NOW).state).toBe("ended");
  // A class pack with every class used.
  const used = client("Pack", { groupPlan: group("10-Class Pack", 20, { kind: "bundle", creditsTotal: 10, creditsRemaining: 0 }) });
  expect(deskStatus(used).label).toBe("EXPIRED");
});

test("bug 4: an annual plan bought Nov 30 2026 ends Nov 30 2027, and the label says the year", () => {
  const now = Date.parse("2026-12-03T10:00:00Z");
  expect(planDateLabel("2027-11-30", now)).toBe("Tue, Nov 30 2027");
  expect(planDateLabel("2026-12-20", now)).toBe("Sun, Dec 20"); // this year: unchanged
  const annual = client("Client Demo", { groupPlan: group("Annual Gym Access", 362, { startsAt: "2026-11-30T09:00:00Z", expiresAt: "2027-11-30T09:00:00Z", status: "active" }) });
  const plans = clientPlans(annual, [], now);
  expect(plans.state).toBe("active");
  expect(planLine(plans, now)).toBe("Annual Gym Access · Until Tue, Nov 30 2027");
});
