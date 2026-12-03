import { expect, test, type Page } from "@playwright/test";
import { GATES } from "../../src/lib/domain/seed";

/** From the welcome screen, through who's visiting and interests, to the time and entrance step. */
async function toEntrance(page: Page) {
  await expect(page.getByRole("heading", { name: "Welcome to Interpretations" })).toBeVisible();
  await page.getByRole("button", { name: "Get started" }).click();
  await page.getByRole("button", { name: "Skip this step" }).click();
  await page.getByRole("button", { name: "I’m open to anything" }).click();
  await expect(page.getByRole("heading", { name: /Make a little time for it/ })).toBeVisible();
}

const entrance = (page: Page) => page.getByRole("combobox", { name: "Where are you starting?" });

/** Builds the route, lands on the map, then opens the journey. */
async function finishOnboarding(page: Page) {
  await page.getByRole("button", { name: "Find my route" }).click();
  await expect(page).toHaveURL(/\/map$/);
  await page.getByRole("link", { name: "Journey" }).click();
  await expect(page.getByTestId("next-stop")).toBeVisible();
}

// Every gate's QR code and NFC tag points at /g/<gate>. Each must land a first-time visitor on the
// welcome flow with that gate already picked as the starting point.
for (const gate of GATES.filter((g) => g.active)) {
  test(`the ${gate.name} QR code onboards a first-time visitor from that gate`, async ({ page }) => {
    await page.goto(`/g/${gate.id}`);
    await toEntrance(page);
    await expect(entrance(page)).toHaveValue(gate.id);
    await finishOnboarding(page);
    await expect(page.getByTestId("here-chip")).toContainText(`at the ${gate.name}`);
  });
}

test("a visitor can say the detected gate is wrong and pick another", async ({ page }) => {
  await page.goto("/g/rooh");
  await toEntrance(page);
  await entrance(page).selectOption({ label: "Rang gate" });
  await finishOnboarding(page);
  await expect(page.getByTestId("here-chip")).toContainText("at the Rang gate");
});

test("opening the site without a scan asks which gate", async ({ page }) => {
  await page.goto("/start");
  await toEntrance(page);
  await expect(entrance(page)).toHaveValue("");
  await expect(page.getByRole("button", { name: "Find my route" })).toBeDisabled();
  await entrance(page).selectOption({ label: "RTA–RAQS gate" });
  await expect(page.getByRole("button", { name: "Find my route" })).toBeEnabled();
});

test("old gate codes from before the real entrances were set now ask which gate", async ({ page }) => {
  for (const old of ["main", "north", "west"]) {
    await page.goto(`/g/${old}`);
    await toEntrance(page);
    await expect(entrance(page)).toHaveValue("");
  }
});

test("the gate list is the four real entrances", async ({ page }) => {
  await page.goto("/start");
  await toEntrance(page);
  await expect(entrance(page).locator("option:not([disabled])")).toHaveText([
    /Rooh reception/,
    /Rizq gate/,
    /Rang gate/,
    /RTA–RAQS gate/,
  ]);
});

test("an unknown gate code still opens onboarding and asks which gate", async ({ page }) => {
  await page.goto("/g/not-a-gate");
  await toEntrance(page);
  await expect(entrance(page)).toHaveValue("");
});

test("gate links work whatever the letter case", async ({ page }) => {
  await page.goto("/g/RIZQ");
  await toEntrance(page);
  await expect(entrance(page)).toHaveValue("rizq");
});

test("a returning visitor who scans another gate goes straight to their journey from there", async ({ page }) => {
  await page.goto("/g/rooh");
  await toEntrance(page);
  await finishOnboarding(page);

  await page.goto("/g/rta-raqs");
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByTestId("next-stop")).toBeVisible();
  await expect(page.getByTestId("here-chip")).toContainText("at the RTA–RAQS gate");
});

test("a visitor who scans a second gate mid-onboarding gets the new gate", async ({ page }) => {
  await page.goto("/g/rooh");
  await toEntrance(page);
  await page.goto("/g/rang");
  await toEntrance(page);
  await expect(entrance(page)).toHaveValue("rang");
});
