import { test, expect } from "@playwright/test";
import { mockBackend } from "./mocks";

// The front desk on a desktop window: tables for what you look things up in,
// a panel beside the page for what you open from it, no phone-style Back link.

const at = (d: number, h: number) => {
  const t = new Date();
  t.setDate(t.getDate() + d);
  t.setHours(h, 0, 0, 0);
  return t.toISOString();
};
const CLIENT = {
  id: "c1", name: "Mona Salah", age: 29, phone: "01000000001", email: null, conditions: null, assignedCoachId: "co1", currentPackage: null,
  groupPlan: { id: "g1", clientId: "c1", kind: "membership", planTypeId: "p1", seriesId: null, name: "1 Month", priceAtSale: 4000, payMethod: "card", creditsTotal: null, creditsRemaining: null, invitationsRemaining: 1, startsAt: at(-20, 10), expiresAt: at(10, 10), status: "active" },
};
const DATA = {
  clients: { clients: [CLIENT] },
  coaches: { coaches: [{ id: "co1", name: "Ali Wael", avatarUrl: null }] },
  activity: {
    activity: [
      { id: "a1", type: "sale_plan", at: at(0, 9), actorName: "Youssef Tarek", clientName: "Mona Salah", amount: 4000, meta: { name: "1 Month", payMethod: "card" } },
      { id: "a2", type: "check_in", at: at(0, 8), actorName: "Youssef Tarek", clientName: "Karim Fathy", amount: null, meta: {} },
    ],
  },
};

test.use({ viewport: { width: 1440, height: 900 } });

test("clients: a table with columns, and a client opens in a side panel", async ({ page }) => {
  await mockBackend(page, "front_desk", DATA);
  await page.goto("/members");
  for (const h of ["Client", "Phone", "Plan", "Status", "Ends / left", "Coach"]) await expect(page.getByRole("columnheader", { name: h })).toBeVisible();
  await expect(page.getByRole("cell", { name: "01000000001" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Ali Wael" })).toBeVisible();

  await page.getByRole("row", { name: /Mona Salah/ }).click();
  const panel = page.getByRole("complementary", { name: "Client profile" });
  await expect(panel.getByRole("heading", { name: "Mona Salah" })).toBeVisible();
  // Beside the table (430px, on the right), not a dialog in the middle.
  const box = await panel.boundingBox();
  expect(box && box.x > 900 && Math.round(box.width) === 430).toBe(true);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("activity: the feed and the log are tables, with no phone-style Back link or second title", async ({ page }) => {
  await mockBackend(page, "front_desk", DATA);
  await page.goto("/activity");
  for (const h of ["When", "Type", "What happened", "By", "Amount"]) await expect(page.getByRole("columnheader", { name: h })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Mona Salah bought 1 Month" })).toBeVisible();
  await page.getByRole("button", { name: /Logs/i }).first().click();
  await expect(page.getByRole("columnheader", { name: "Event" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "sale_plan" })).toBeVisible();
  // The sidebar already goes back to the desk; the title is in the page header once.
  await expect(page.getByRole("button", { name: "Front Desk" })).toHaveCount(0);
  await expect(page.getByText("Activity", { exact: true })).toHaveCount(2); // sidebar link + page title
});

test("desktop pages fill the width up to 1440px, then stay 1440px and centred, title and page lined up", async ({ page }) => {
  await mockBackend(page, "front_desk", { ...DATA, "front-desk/summary": { todayCheckIns: 1, todayDropIns: 0, activeNow: 0, recent: [] }, classes: { classes: [] } });
  const measure = async () =>
    page.evaluate(() => {
      const body = document.querySelector(".bq-shell-inner-desk-body") as HTMLElement;
      const head = document.querySelector(".bq-shell-inner-desk-header") as HTMLElement;
      const pad = (el: HTMLElement) => {
        const s = getComputedStyle(el);
        return { l: parseFloat(s.paddingLeft), r: parseFloat(s.paddingRight), w: el.clientWidth };
      };
      return { body: pad(body), head: pad(head) };
    });
  await page.setViewportSize({ width: 2400, height: 900 });
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Drop-in pass", exact: true })).toBeVisible();
  const wide = await measure();
  expect(Math.round(wide.body.w - wide.body.l - wide.body.r)).toBe(1440); // never wider than the limit
  expect(Math.abs(wide.body.l - wide.body.r)).toBeLessThan(1); // centred
  expect(wide.head.l).toBe(wide.body.l); // the title lines up with the page
  await page.setViewportSize({ width: 1500, height: 900 });
  const narrow = await measure();
  expect(narrow.body.l).toBe(32); // under the limit it fills: just the normal page padding
});

test("account: the settings page fills the page like every other desktop screen", async ({ page }) => {
  await page.setViewportSize({ width: 1800, height: 900 });
  await mockBackend(page, "front_desk", DATA);
  await page.goto("/account");
  const card = page.getByRole("button", { name: "Account Settings" });
  await expect(card).toBeVisible();
  const w = (await card.boundingBox())?.width ?? 0;
  expect(w).toBeGreaterThan(1000); // 1800 wide window, less the sidebar and the page padding
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
});

test("desk home: two columns on a wide window", async ({ page }) => {
  await mockBackend(page, "front_desk", { ...DATA, "front-desk/summary": { todayCheckIns: 1, todayDropIns: 0, activeNow: 0, recent: [] }, classes: { classes: [] } });
  await page.goto("/");
  const quick = await page.getByRole("button", { name: "Drop-in pass", exact: true }).boundingBox();
  const classes = await page.getByText("Today's classes", { exact: true }).boundingBox();
  const next = await page.getByText("Recent activity", { exact: true }).boundingBox();
  // "Recent activity" sits in the side column, to the right of Today's classes; the quick passes sit in the sky above.
  expect(quick && classes && next && next.x > classes.x + 400 && quick.y < classes.y).toBe(true);
});

test("drop-in: the Class session / Walk-in switch never shows a scrollbar", async ({ page }) => {
  await mockBackend(page, "front_desk", { ...DATA, "front-desk/summary": { todayCheckIns: 0, todayDropIns: 0, activeNow: 0, recent: [] }, classes: { classes: [] } });
  await page.goto("/");
  await page.getByRole("button", { name: "Drop-in pass", exact: true }).click();
  const track = page.locator(".bq-segmented-track").first();
  await expect(track).toBeVisible();
  // The control may scroll sideways for a long list, but must never draw a bar: a desktop browser
  // would show a full one for a single pixel of rounding (this one is 239px wide with 240px of content).
  const noBar = await track.evaluate((el) => getComputedStyle(el).scrollbarWidth === "none" && getComputedStyle(el, "::-webkit-scrollbar").display === "none");
  expect(noBar).toBe(true);
});
