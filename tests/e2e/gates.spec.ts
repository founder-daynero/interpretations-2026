import { expect, test, type Page } from "@playwright/test";
import { GATES } from "../../src/lib/domain/seed";

/** The sign-in step of the welcome: these tests carry on without an email. */
async function skipSignIn(page: Page) {
  await page.getByRole("button", { name: "Skip, no email needed" }).click();
}

/** The three taps: who's visiting, a mix of everything, then the map. */
async function onboard(page: Page) {
  await expect(page.getByRole("heading", { name: /Which exhibition/ })).toBeVisible();
  await page.getByRole("button", { name: /^Interim/ }).click();
  await page.getByRole("button", { name: "Guest", exact: true }).click();
  await skipSignIn(page);
  await page.getByRole("button", { name: "Show me a mix" }).click();
  await expect(page).toHaveURL(/\/map$/);
}

/** Opens the journey from the map. */
async function toPlan(page: Page) {
  await page.getByRole("link", { name: "My plan" }).click();
  await expect(page.getByTestId("next-stop")).toBeVisible();
}

// Every gate's QR code and NFC tag points at /g/<gate>. Each must land a first-time visitor on the
// welcome flow and start their route from that gate, without asking.
for (const gate of GATES.filter((g) => g.active)) {
  test(`the ${gate.name} QR code onboards a first-time visitor from that gate`, async ({ page }) => {
    await page.goto(`/g/${gate.id}`);
    await onboard(page);
    await toPlan(page);
    await expect(page.getByTestId("here-chip")).toContainText(`at the ${gate.name}`);
  });
}

test("opening the site without a scan starts you at the Rooh reception, the only entrance", async ({ page }) => {
  await page.goto("/start");
  await onboard(page);
  await expect(page.getByTestId("here-status")).toContainText("Rooh reception");
  await expect(page.getByTestId("here-status")).not.toContainText("Where are you?");
  await page.getByRole("button", { name: "Change", exact: true }).click();
  const picker = page.getByTestId("here-picker");
  await expect(picker.getByRole("button", { name: "Rooh reception" })).toBeVisible();
  for (const name of ["Rizq gate", "Rang gate", "RTA–RAQS gate"])
    await expect(picker.getByRole("button", { name })).toHaveCount(0);
  // Picking it closes the picker, which would otherwise sit over the tabs on wide screens.
  await picker.getByRole("button", { name: "Rooh reception" }).click();
  await expect(picker).toBeHidden();
  await toPlan(page);
  await expect(page.getByTestId("here-chip")).toContainText("at the Rooh reception");
});

test("old, closed or unknown gate codes still onboard, and start at the Rooh reception", async ({ page }) => {
  for (const old of ["main", "not-a-gate", "rizq", "rang", "rta-raqs"]) {
    await page.goto(`/g/${old}`);
    await onboard(page);
    await expect(page.getByTestId("here-status")).toContainText("Rooh reception");
    await page.evaluate(() => localStorage.clear());
  }
});

test("gate links work whatever the letter case", async ({ page }) => {
  await page.goto("/g/ROOH");
  await onboard(page);
  await toPlan(page);
  await expect(page.getByTestId("here-chip")).toContainText("at the Rooh reception");
});

test("a returning visitor who scans the Rooh code again goes straight to their journey", async ({ page }) => {
  await page.goto("/g/rooh");
  await onboard(page);

  await page.goto("/g/rooh");
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByTestId("next-stop")).toBeVisible();
  await expect(page.getByTestId("here-chip")).toContainText("at the Rooh reception");
});
