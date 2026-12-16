import { expect, test } from "@playwright/test";

// Without Supabase env, /t/demo-<n> tokens stand in for real NFC tag tokens.
test("tapping a tag collects the badge once", async ({ page }) => {
  await page.goto("/t/demo-12");
  await expect(page.getByTestId("badge-result")).toHaveAttribute("data-status", "collected");
  await expect(page.getByRole("heading", { name: "Badge collected" })).toBeVisible();

  await page.goto("/t/demo-12");
  await expect(page.getByTestId("badge-result")).toHaveAttribute("data-status", "already");

  await page.goto("/scrapbook");
  await expect(page.getByText("1 of 34 badges")).toBeVisible();
});

test("a second badge straight away is refused", async ({ page }) => {
  await page.goto("/t/demo-3");
  await expect(page.getByTestId("badge-result")).toHaveAttribute("data-status", "collected");
  await page.goto("/t/demo-4");
  await expect(page.getByTestId("badge-result")).toHaveAttribute("data-status", "too_fast");
});

test("unknown tags are rejected", async ({ page }) => {
  await page.goto("/t/not-a-real-tag");
  await expect(page.getByRole("heading", { name: "This tag isn't recognised" })).toBeVisible();
});

test("a new badge springs in; one already held doesn't", async ({ page }) => {
  await page.goto("/t/demo-12");
  await expect(page.getByTestId("badge-art").locator(".badge-pop")).toBeVisible();
  await expect(page.getByTestId("badge-art").locator(".badge-confetti")).toHaveCount(16);
  await page.goto("/t/demo-12");
  await expect(page.getByTestId("badge-result")).toHaveAttribute("data-status", "already");
  await expect(page.getByTestId("badge-art").locator(".badge-confetti")).toHaveCount(0);
});

test("saying you're at a stop reminds a student to collect its badge, with a scanner a tap away", async ({ page }) => {
  await page.goto("/start");
  await page.getByRole("button", { name: /^Interim/ }).click();
  await page.getByRole("button", { name: "Learner", exact: true }).click();
  await page.getByRole("button", { name: "Start my scrapbook" }).click();
  await page.getByRole("button", { name: "Skip, no email needed" }).click();
  await page.getByRole("button", { name: "Show me a mix" }).click();
  await expect(page).toHaveURL(/\/map/);
  await page.getByRole("link", { name: "My plan", exact: true }).click();

  const card = page.getByTestId("next-stop");
  const title = await card.locator("h3").innerText();
  await card.getByRole("button", { name: "I'm at this stop" }).click();
  const reminder = page.getByRole("dialog", { name: /Collect the .* badge/ });
  await expect(reminder).toBeVisible();
  await expect(reminder).toContainText(title, { ignoreCase: true });
  await reminder.getByRole("button", { name: "Got it" }).click();
  await expect(reminder).toBeHidden();
  // The card now offers the reminder again until the badge is collected.
  await expect(card.getByText("You're here")).toBeVisible();
  await card.getByRole("button", { name: "Collect the badge" }).click();
  await expect(reminder).toBeVisible();

  // The scanner opens over everything and closes again; this test browser has no camera to read with.
  await reminder.getByRole("button", { name: "Scan the QR code" }).click();
  const scanner = page.getByTestId("qr-scanner");
  await expect(scanner).toBeVisible();
  await scanner.getByRole("button", { name: "Close the scanner" }).click();
  await expect(scanner).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(reminder).toBeHidden();

  // The scanner is also on the plan's top bar and the scrapbook.
  await expect(page.getByTestId("journey-here").getByRole("button", { name: "Scan badge" })).toBeVisible();
  await page.goto("/scrapbook");
  await expect(page.getByRole("button", { name: "Scan a badge QR code" })).toBeVisible();
});

test("guests collect badges too: the reminder, the scanner and the Scrapbook tab", async ({ page }) => {
  await page.goto("/start");
  await page.getByRole("button", { name: "Skip, just show me the map" }).click();
  await page.getByRole("link", { name: "My plan", exact: true }).click();
  await expect(
    page.getByRole("navigation", { name: "Sections" }).getByRole("link", { name: "Scrapbook" }),
  ).toBeVisible();
  const card = page.getByTestId("next-stop");
  await card.getByRole("button", { name: /I'm at this stop|Collect the badge/ }).click();
  await expect(page.getByTestId("badge-reminder")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("journey-here").getByRole("button", { name: "Scan badge" })).toBeVisible();
});

test("Interlude visitors have no badges to collect", async ({ page }) => {
  await page.goto("/start");
  await page.getByRole("button", { name: /^Interlude/ }).click();
  await page.getByRole("button", { name: "Guest", exact: true }).click();
  await page.getByRole("button", { name: "Skip, no email needed" }).click();
  await expect(page).toHaveURL(/\/map/);
  await page.getByRole("link", { name: "My plan", exact: true }).click();
  await page
    .getByTestId("next-stop")
    .getByRole("button", { name: /I'm at this stop/ })
    .click();
  await expect(page.getByTestId("badge-reminder")).toHaveCount(0);
  await expect(page.getByTestId("qr-scan-button")).toHaveCount(0);
});
