import { expect, test, type Page } from "@playwright/test";
import { GATES } from "../../src/lib/domain/seed";

/** From the welcome screen to the entrance check. */
async function toEntrance(page: Page) {
  await expect(page.getByRole("heading", { name: "Welcome to Interpretations" })).toBeVisible();
  await page.getByRole("button", { name: "Get started" }).click();
  await page.getByRole("button", { name: "Start my journey" }).click();
}

async function finishOnboarding(page: Page) {
  await page.getByRole("button", { name: "Continue as a guest" }).click();
  await page.getByRole("button", { name: "Surprise me" }).click();
  await page.getByRole("button", { name: "Start the journey" }).click();
  await expect(page.getByTestId("next-stop")).toBeVisible();
}

// Every gate's QR code and NFC tag points at /g/<gate>. Each must land a first-time visitor on the
// welcome flow with that gate already picked, so the entrance screen only asks "right?".
for (const gate of GATES.filter((g) => g.active)) {
  test(`the ${gate.name} QR code onboards a first-time visitor from that gate`, async ({ page }) => {
    await page.goto(`/g/${gate.id}`);
    await toEntrance(page);
    await expect(page.getByRole("heading", { name: `You came in at ${gate.name}` })).toBeVisible();
    await page.getByRole("button", { name: "Yes, that's right" }).click();
    await finishOnboarding(page);
    await expect(page.getByTestId("here-chip")).toContainText(`at the ${gate.name}`);
  });
}

test("a visitor can say the detected gate is wrong and pick another", async ({ page }) => {
  await page.goto("/g/rooh");
  await toEntrance(page);
  await page.getByRole("button", { name: "No, I came in another way" }).click();
  await page.getByRole("radio", { name: /Rang gate/ }).click();
  await expect(page.getByRole("radio", { name: /Rang gate/ })).toHaveAttribute("aria-checked", "true");
  await page.getByRole("button", { name: "Continue" }).click();
  await finishOnboarding(page);
  await expect(page.getByTestId("here-chip")).toContainText("at the Rang gate");
});

test("opening the site without a scan asks which gate", async ({ page }) => {
  await page.goto("/start");
  await toEntrance(page);
  await expect(page.getByRole("heading", { name: /Which gate did you use/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue" })).toBeDisabled();
  await page.getByRole("radio", { name: /RTA–RAQS gate/ }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("button", { name: "Continue as a guest" })).toBeVisible();
});

test("old gate codes from before the real entrances were set now ask which gate", async ({ page }) => {
  for (const old of ["main", "north", "west"]) {
    await page.goto(`/g/${old}`);
    await toEntrance(page);
    await expect(page.getByRole("heading", { name: /Which gate did you use/ })).toBeVisible();
  }
});

test("the gate list is the four real entrances", async ({ page }) => {
  await page.goto("/start");
  await toEntrance(page);
  const gates = page.getByRole("radiogroup", { name: "You came in through" }).getByRole("radio");
  await expect(gates).toHaveText([/Rooh reception/, /Rizq gate/, /Rang gate/, /RTA–RAQS gate/]);
});

test("an unknown gate code still opens onboarding and asks which gate", async ({ page }) => {
  await page.goto("/g/not-a-gate");
  await toEntrance(page);
  await expect(page.getByRole("heading", { name: /Which gate did you use/ })).toBeVisible();
});

test("gate links work whatever the letter case", async ({ page }) => {
  await page.goto("/g/RIZQ");
  await toEntrance(page);
  await expect(page.getByRole("heading", { name: "You came in at Rizq gate" })).toBeVisible();
});

test("a returning visitor who scans another gate goes straight to their journey from there", async ({ page }) => {
  await page.goto("/g/rooh");
  await toEntrance(page);
  await page.getByRole("button", { name: "Yes, that's right" }).click();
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
  await expect(page.getByRole("heading", { name: "You came in at Rang gate" })).toBeVisible();
});
