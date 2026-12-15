import { expect, test, type Page } from "@playwright/test";
import { GATES } from "../../src/lib/domain/seed";

/** The three taps: who's visiting, a mix of everything, then the map. */
async function onboard(page: Page) {
  await expect(page.getByRole("heading", { name: /Which exhibition/ })).toBeVisible();
  await page.getByRole("button", { name: /^Interim/ }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Guest", exact: true }).click();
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

test("opening the site without a scan asks on the map where you are, offering the four real entrances", async ({
  page,
}) => {
  await page.goto("/start");
  await onboard(page);
  await expect(page.getByTestId("here-status")).toContainText("Where are you?");
  await page.getByTestId("here-status").click();
  const picker = page.getByTestId("here-picker");
  for (const name of ["Rooh reception", "Rizq gate", "Rang gate", "RTA–RAQS gate"])
    await expect(picker.getByRole("button", { name })).toBeVisible();
  await picker.getByRole("button", { name: "Rang gate" }).click();
  await toPlan(page);
  await expect(page.getByTestId("here-chip")).toContainText("at the Rang gate");
});

test("old or unknown gate codes still onboard, then ask on the map", async ({ page }) => {
  for (const old of ["main", "not-a-gate"]) {
    await page.goto(`/g/${old}`);
    await onboard(page);
    await expect(page.getByTestId("here-status")).toContainText("Where are you?");
    await page.evaluate(() => localStorage.clear());
  }
});

test("gate links work whatever the letter case", async ({ page }) => {
  await page.goto("/g/RIZQ");
  await onboard(page);
  await toPlan(page);
  await expect(page.getByTestId("here-chip")).toContainText("at the Rizq gate");
});

test("a returning visitor who scans another gate goes straight to their journey from there", async ({ page }) => {
  await page.goto("/g/rooh");
  await onboard(page);

  await page.goto("/g/rta-raqs");
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByTestId("next-stop")).toBeVisible();
  await expect(page.getByTestId("here-chip")).toContainText("at the RTA–RAQS gate");
});

test("a visitor who scans a second gate mid-onboarding gets the new gate", async ({ page }) => {
  await page.goto("/g/rooh");
  await expect(page.getByRole("heading", { name: /Which exhibition/ })).toBeVisible();
  await page.goto("/g/rang");
  await onboard(page);
  await toPlan(page);
  await expect(page.getByTestId("here-chip")).toContainText("at the Rang gate");
});
