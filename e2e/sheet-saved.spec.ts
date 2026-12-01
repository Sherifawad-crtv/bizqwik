import { test, expect, type Page } from "@playwright/test";
import { mockBackend } from "./mocks";

// A form that stays open after saving and clears itself must not ask "Discard
// changes?" when you close it: what was entered is already saved. Typing
// something new afterwards is unsaved again, and still asks.

const at = (d: number, h: number) => {
  const t = new Date();
  t.setDate(t.getDate() + d);
  t.setHours(h, 0, 0, 0);
  return t.toISOString();
};
const CLIENT = {
  id: "c1", name: "Mona Salah", age: 29, phone: "01000000001", email: "m@x.com", conditions: null, assignedCoachId: null, currentPackage: null,
  groupPlan: { id: "g1", clientId: "c1", kind: "membership", planTypeId: "p1", seriesId: null, name: "1 Month", priceAtSale: 4000, payMethod: "card", creditsTotal: null, creditsRemaining: null, invitationsRemaining: 2, startsAt: at(-20, 10), expiresAt: at(10, 10), status: "active" },
};

async function boot(page: Page) {
  await mockBackend(page, "front_desk", {
    "front-desk/summary": { todayCheckIns: 0, todayDropIns: 0, activeNow: 0, recent: [] },
    classes: { classes: [{ id: "k1", seriesId: "s1", title: "Advanced", description: null, startsAt: at(0, 23), price: 400, status: "active", bookedCount: 0 }] },
    clients: { clients: [CLIENT] },
    invitations: () => ({ body: { invitationsRemaining: 1 } }),
    "drop-ins": () => ({ body: {} }),
  });
  await page.goto("/");
}

test("guest invitation: after it's recorded, closing the sheet doesn't ask to discard", async ({ page }) => {
  await boot(page);
  await page.getByRole("button", { name: "Guest invitation", exact: true }).click();
  await page.getByText("Mona Salah").first().click();
  await page.getByLabel("GUEST NAME", { exact: true }).fill("Sara");
  await page.getByLabel("GUEST PHONE", { exact: true }).fill("0111");
  await page.getByLabel("VISIT DATE", { exact: true }).fill(at(2, 10).slice(0, 10));
  await page.getByRole("button", { name: "Record invitation" }).click();
  await expect(page.getByText(/Invitation recorded/)).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText("Discard changes?")).toHaveCount(0);
});

test("guest invitation: typing a new guest after a save is unsaved again, and closing asks", async ({ page }) => {
  await boot(page);
  await page.getByRole("button", { name: "Guest invitation", exact: true }).click();
  await page.getByText("Mona Salah").first().click();
  await page.getByLabel("GUEST NAME", { exact: true }).fill("Sara");
  await page.getByLabel("GUEST PHONE", { exact: true }).fill("0111");
  await page.getByLabel("VISIT DATE", { exact: true }).fill(at(2, 10).slice(0, 10));
  await page.getByRole("button", { name: "Record invitation" }).click();
  await expect(page.getByText(/Invitation recorded/)).toBeVisible();

  await page.getByLabel("GUEST NAME", { exact: true }).fill("Next guest");
  await page.keyboard.press("Escape");
  await expect(page.getByText("Discard changes?")).toBeVisible();
});

test("drop-in: after a walk-in is recorded, closing the sheet doesn't ask to discard", async ({ page }) => {
  await boot(page);
  await page.getByRole("button", { name: "Drop-in pass", exact: true }).click();
  await page.getByRole("button", { name: "WALK-IN", exact: true }).click();
  await page.getByRole("button", { name: "Link member" }).click();
  await page.getByText("Mona Salah").first().click();
  await page.getByPlaceholder("e.g. Open gym").fill("Open gym");
  await page.locator('input[type="number"]').fill("400");
  await page.getByRole("button", { name: /^Charge / }).click();
  await expect(page.getByText(/Drop-in recorded/)).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText("Discard changes?")).toHaveCount(0);
});
