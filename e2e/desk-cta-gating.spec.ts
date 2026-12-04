import { test, expect, type Page } from "@playwright/test";
import { mockBackend } from "./mocks";

// A button that needs something filled in first stays off until it is. These
// are the front desk forms where that applies; buttons that need no input
// (check-in, Arrived, confirm dialogs, Back) are never gated.

const at = (d: number, h: number) => {
  const t = new Date();
  t.setDate(t.getDate() + d);
  t.setHours(h, 0, 0, 0);
  return t.toISOString();
};
const CLIENT = {
  id: "c1", name: "Mona Salah", age: 29, phone: "01000000001", email: null, conditions: null, assignedCoachId: null, currentPackage: null,
  groupPlan: { id: "g1", clientId: "c1", kind: "membership", planTypeId: "p1", seriesId: null, name: "1 Month", priceAtSale: 4000, payMethod: "card", creditsTotal: null, creditsRemaining: null, invitationsRemaining: 2, startsAt: at(-20, 10), expiresAt: at(10, 10), status: "active" },
};
const DATA = {
  "front-desk/summary": { todayCheckIns: 0, todayDropIns: 0, activeNow: 0, recent: [] },
  classes: { classes: [{ id: "k1", seriesId: "s1", title: "Advanced", description: null, startsAt: at(0, 23), price: 400, status: "active", bookedCount: 0 }] },
  clients: { clients: [CLIENT] },
  coaches: { coaches: [{ id: "co1", name: "Ali Wael", avatarUrl: null }] },
  "clients/refundable/c1": { paid: 4000, refunded: 0, refundable: 4000 },
};

async function boot(page: Page) {
  await mockBackend(page, "front_desk", DATA);
}
async function openClient(page: Page) {
  await page.goto("/members");
  await page.getByText("Mona Salah").first().click();
  await page.getByRole("button", { name: "More", exact: true }).click(); // desktop: the row opens the profile panel; its ••• opens the client sheet
}

test("drop-in: the charge button waits for a member and a class", async ({ page }) => {
  await boot(page);
  await page.goto("/drop-in");
  const charge = page.getByRole("button", { name: /Confirm drop-in|^Charge / });
  await expect(charge).toBeDisabled();
  await page.getByRole("button", { name: "Link member" }).click();
  await page.getByText("Mona Salah").first().click();
  await expect(charge).toBeEnabled();
});

test("guest invitation: record stays off until the guest's name, phone and date are in", async ({ page }) => {
  await boot(page);
  await page.goto("/invitations");
  await page.getByText("Mona Salah").first().click();
  const record = page.getByRole("button", { name: "Record invitation" });
  await expect(record).toBeDisabled();
  await page.getByLabel("GUEST NAME", { exact: true }).fill("Sara");
  await page.getByLabel("GUEST PHONE", { exact: true }).fill("0111");
  await expect(record).toBeDisabled();
  await page.getByLabel("VISIT DATE", { exact: true }).fill(at(2, 10).slice(0, 10));
  await expect(record).toBeEnabled();
});

test("refund: off until there's an amount, and off again above what can be refunded", async ({ page }) => {
  await boot(page);
  await openClient(page);
  await page.getByRole("button", { name: "More options" }).click();
  await page.getByRole("button", { name: /Issue a refund/ }).click();
  const issue = page.getByRole("button", { name: "Issue refund" });
  await expect(issue).toBeDisabled();
  await page.getByLabel("AMOUNT (EGP)", { exact: true }).fill("500");
  await expect(issue).toBeEnabled();
  await page.getByLabel("AMOUNT (EGP)", { exact: true }).fill("9000");
  await expect(issue).toBeDisabled();
  await page.getByLabel("AMOUNT (EGP)", { exact: true }).fill("4000");
  await expect(issue).toBeEnabled();
});

test("invite to app: send stays off until the email looks like one", async ({ page }) => {
  await boot(page);
  await openClient(page);
  await page.getByRole("button", { name: "More options" }).click();
  await page.getByRole("button", { name: /Invite to app|Re-invite/ }).click();
  const send = page.getByRole("button", { name: "Send invitation" });
  await expect(send).toBeDisabled();
  await page.getByLabel("EMAIL", { exact: true }).fill("mona@");
  await expect(send).toBeDisabled();
  await page.getByLabel("EMAIL", { exact: true }).fill("mona@x.com");
  await expect(send).toBeEnabled();
});

test("buttons that need no input are never gated", async ({ page }) => {
  await boot(page);
  await page.goto("/");
  for (const name of ["New client", "Drop-in pass", "Guest invitation"]) {
    await expect(page.getByRole("button", { name, exact: true })).toBeEnabled();
  }
  await openClient(page);
  await expect(page.getByRole("dialog").getByRole("button", { name: "Check in", exact: true })).toBeEnabled();
});
