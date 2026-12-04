import { test, expect } from "@playwright/test";
import { mockBackend } from "./mocks";

// The founder's seven redesigned screens, in English and Arabic, on a phone and a desktop.
// Mocked backend only: nothing here touches the shared database.
const SHOTS = process.env.FOUNDER_SHOTS ?? "";
const now = new Date();
const mk = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
const CUR = mk(now);
const months = Array.from({ length: now.getMonth() + 1 }, (_, i) => `${now.getFullYear()}-${String(i + 1).padStart(2, "0")}`);
const iso = (offsetDays: number, h = 10) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + offsetDays, h, 0).toISOString();
const day = (offset: number) => iso(offset).slice(0, 10);

const rollup = (id: string, name: string, state: "logging" | "settled" | "paid", count: number, tier = "Senior") => ({
  coachId: id, name, email: `${id}@x.dev`, role: "coach", avatarUrl: null, tierId: "t1", tierName: tier, rate: 300, count,
  groupTotal: count * 300 - 600, privateTotal: 600, packageCount: 1, total: count * 300, state, settledAt: null, paidAt: state === "paid" ? iso(-3) : null,
  paidAmount: state === "paid" ? count * 300 : 0, remaining: state === "settled" ? count * 300 : 0,
});
const monthRows = (m: string) => {
  const early = m < CUR;
  return { rows: [rollup("c1", "Omar Hassan", early && m === months[months.length - 2] ? "settled" : early ? "paid" : "logging", 14), rollup("c2", "Nour Adel", early ? "paid" : "settled", 9, "Junior"), rollup("c3", "Karim Fathy", early ? "paid" : "logging", 0)] };
};

const handlers: Record<string, unknown> = {
  "accounting/pnl": { trend: months.slice(-6).map((m, i) => ({ month: m, netRevenue: 40000 + i * 6500, coachPayouts: 11000 + i * 900, otherExpenses: 9000, profit: 0 })) },
  revenue: {
    months: [], totals: { revenue: 0, payouts: 0, profit: 0 }, walletLiability: 0,
    byService: [{ key: "a", label: "Calisthenics", amount: 30000 }, { key: "b", label: "Yoga", amount: 12000 }],
    byType: [{ key: "m", label: "Memberships", amount: 28000 }, { key: "d", label: "Drop-ins", amount: 9000 }, { key: "p", label: "PT packages", amount: 5000 }],
    byCoach: [{ coachId: "c1", name: "Omar Hassan", revenue: 5000, payouts: 4200 }, { coachId: "c2", name: "Nour Adel", revenue: 2000, payouts: 2700 }],
    activeSubscribers: { total: 64, groupPlans: 50, ptPackages: 14, byPlanKind: { membership: 30, class_monthly: 10, bundle: 10 } },
  },
  tiers: { tiers: [{ id: "t1", name: "Senior", rate: 300, privateCutPct: 60 }] },
  clients: {
    clients: [
      { id: "cl1", name: "Farida Nasser", age: 28, phone: "0100 111 2222", conditions: null, assignedCoachId: "c1", groupPlan: { id: "g1", clientId: "cl1", kind: "membership", planTypeId: "pt1", seriesId: null, name: "3-Month Gym Access", priceAtSale: 2100, payMethod: "cash", creditsTotal: null, creditsRemaining: null, invitationsRemaining: 0, startsAt: iso(-80), expiresAt: iso(6), status: "active" }, currentPackage: null },
      { id: "cl2", name: "Hana Samir", age: 31, conditions: null, assignedCoachId: "c2", currentPackage: { id: "p1", clientId: "cl2", bundleTypeId: "b1", coachId: "c2", purchaseDate: iso(-20), expiryDate: iso(20), sessionsIncluded: 12, sessionsRemaining: 2, priceAtSale: 3600, coachCutAtSale: 60, status: "active", createdBy: "x" } },
      { id: "cl3", name: "Ahmed Samy", age: 35, conditions: null, assignedCoachId: null, currentPackage: null, lastGroupPlan: { id: "g2", clientId: "cl3", kind: "membership", planTypeId: "pt1", seriesId: null, name: "Monthly Gym Access", priceAtSale: 900, payMethod: "cash", creditsTotal: null, creditsRemaining: null, invitationsRemaining: 0, startsAt: iso(-60), expiresAt: iso(-10), status: "finished" } },
      { id: "cl4", name: "Mona Khaled", age: 24, conditions: null, assignedCoachId: "c1", currentPackage: null },
    ],
  },
  activity: {
    activity: [
      { id: "a1", type: "sale_plan", amount: 2100, clientName: "Ahmed Samy", actorName: "Zed Frontdesk", meta: { name: "3-Month Gym Access" }, at: iso(0, 11) },
      { id: "a2", type: "points_earned", amount: 21000, clientName: "Ahmed Samy", actorName: null, meta: null, at: iso(0, 11) },
      { id: "a3", type: "check_in", amount: null, clientName: "Farida Nasser", actorName: "Zed Frontdesk", meta: null, at: iso(-1, 9) },
      { id: "a4", type: "check_in", amount: null, clientName: "Farida Nasser", actorName: "Zed Frontdesk", meta: null, at: new Date(Date.parse(iso(-1, 9)) + 9 * 60000).toISOString() },
      { id: "a5", type: "refund_desk", amount: 900, clientName: "Ahmed Samy", actorName: "Zed Frontdesk", meta: { payMethod: "cash" }, at: iso(-2, 15) },
      { id: "a6", type: "sale_plan", amount: 900, clientName: "Ahmed Samy", actorName: "Zed Frontdesk", meta: { name: "Monthly Gym Access" }, at: iso(-4, 15) },
    ],
  },
  "class-series": { series: [{ id: "s1", title: "Calisthenics", description: null, weekdays: [6, 1, 3], startTime: "18:00", durationMin: 60, dropInPrice: 150, monthlyPrice: 900, status: "active", activeMonthlySubscribers: 12 }, { id: "s2", title: "Old Yoga", description: null, weekdays: [2], startTime: "09:00", durationMin: 45, dropInPrice: 120, monthlyPrice: 700, status: "ended" }] },
  classes: { classes: [{ id: "k1", seriesId: "s1", title: "Calisthenics", description: null, startsAt: iso(1, 18), price: 150, status: "active", bookedCount: 8, planSeats: 5, dropInSeats: 3 }, { id: "k2", seriesId: "s1", title: "Calisthenics", description: null, startsAt: iso(3, 18), price: 150, status: "active", bookedCount: 0 }] },
  "plan-types": { planTypes: [{ id: "pt1", kind: "membership", name: "3-Month Gym Access", price: 2100, durationMonths: 3, credits: null, invitationsAllowance: 0, active: true }, { id: "pt2", kind: "bundle", name: "12 Class Bundle", price: 1500, durationMonths: 2, credits: 12, invitationsAllowance: 0, active: true }] },
  "bundle-types": { bundleTypes: [{ id: "b1", name: "12 PT Sessions", price: 3600, sessionsIncluded: 12, expiryDays: 60, active: true }] },
};
for (const m of months) {
  handlers[`month/${m}`] = monthRows(m);
  for (const c of ["c1", "c2", "c3"]) {
    handlers[`sessions/${c}/${m}`] = { sessions: m === CUR && c === "c1" ? [{ id: "x1", coachId: "c1", month: m, date: day(0), createdBy: "c1", kind: "group" }] : [] };
    handlers[`packages/by-coach/${c}/${m}`] = { packages: [] };
  }
}

const SCREENS: [string, string][] = [
  ["overview", "/oversight"], ["team", "/coaches"], ["coach", "/coaches/c1"], ["clients", "/clients"], ["client", "/clients/cl1"],
  ["catalog", "/catalog"], ["sessions", "/classes"], ["history-payouts", "/history?view=payouts"], ["history-activity", "/history?view=activity"],
];

for (const lang of ["en", "ar"] as const) {
  for (const [vw, size] of [["phone", { width: 375, height: 812 }], ["desktop", { width: 1440, height: 900 }]] as const) {
    test.describe(`${lang} ${vw}`, () => {
      test.use({ viewport: size });
      for (const [name, url] of SCREENS) {
        test(`${name} renders`, async ({ page }) => {
          const errors: string[] = [];
          page.on("pageerror", (e) => errors.push(e.message));
          await page.addInitScript((l) => localStorage.setItem("bizqwik.lang", l), lang);
          await mockBackend(page, "dept_head", handlers);
          await page.goto(url);
          await page.waitForLoadState("networkidle");
          await page.waitForTimeout(700);
          expect(await page.locator("html").getAttribute("dir")).toBe(lang === "ar" ? "rtl" : "ltr");
          expect(errors).toEqual([]);
          if (SHOTS) await page.screenshot({ path: `${SHOTS}/${lang}-${vw}-${name}.png`, fullPage: true });
        });
      }
    });
  }
}
