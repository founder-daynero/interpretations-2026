import { expect, test, type Page } from "@playwright/test";

/** Taps interests on the picker by name, then builds the journey. */
async function pickInterests(page: Page, names: string[]) {
  await expect(page.getByRole("heading", { name: "What are you into?" })).toBeVisible();
  for (const name of names) {
    const tile = page.getByRole("button", { name: new RegExp(`^${name}`) });
    await tile.click();
    await expect(tile).toHaveAttribute("aria-pressed", "true");
  }
  await page.getByRole("button", { name: "Build my journey" }).click();
}

test("a gate link starts onboarding and builds a 7-stop journey", async ({ page }) => {
  await page.goto("/g/rizq");
  await expect(page.getByRole("heading", { name: "Welcome to Interpretations" })).toBeVisible();
  await page.getByRole("button", { name: "Get started" }).click();
  await expect(page.getByRole("heading", { name: /Collect 35 mascots/ })).toBeVisible();
  await page.getByRole("button", { name: "Start my journey" }).click();

  // The scanned gate is already picked, so this is just a check.
  await expect(page.getByRole("heading", { name: "You came in at Rizq gate" })).toBeVisible();
  await page.getByRole("button", { name: "Yes, that's right" }).click();

  await expect(page.getByText("something special lands in your inbox")).toBeVisible();
  await page.getByLabel("Your email").fill("Visitor@Example.com ");
  await page.getByRole("button", { name: "Continue with email" }).click();

  await pickInterests(page, ["Sound and machines", "Nature and climate"]);

  await expect(page.getByRole("heading", { name: "Your seven stops" })).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveCount(7);
  await page.getByRole("button", { name: "Start the journey" }).click();

  await expect(page.getByTestId("next-stop")).toBeVisible();
  await expect(page.getByTestId("journey-here")).toBeVisible();
  await expect(page.getByRole("link", { name: /on the map/ })).toBeVisible();
  // The rest of the journey folds away until asked for.
  const timeline = page.getByTestId("timeline");
  await expect(timeline).toBeHidden();
  await page.getByRole("button", { name: /Your full journey/ }).click();
  await expect(timeline.getByRole("listitem")).toHaveCount(7);

  // The next-stop card opens and closes.
  const card = page.getByTestId("next-stop");
  await card.getByRole("button", { expanded: false }).click();
  await expect(card.getByRole("link", { name: "Show on map" })).toBeVisible();
  await card.getByRole("button", { expanded: true }).click();
  await expect(card.getByRole("link", { name: "Show on map" })).toBeHidden();
});

test("interests can be picked with the keyboard", async ({ page }) => {
  await page.goto("/start");
  await page.getByRole("button", { name: "Get started" }).click();
  await page.getByRole("button", { name: "Start my journey" }).click();
  await page.getByRole("button", { name: /Not sure\? Start from/ }).click();
  await page.getByRole("button", { name: "Continue as a guest" }).click();
  await expect(page.getByRole("button", { name: "Build my journey" })).toBeDisabled();
  await page.getByRole("button", { name: /^Sound and machines/ }).focus();
  await page.keyboard.press("Space");
  await expect(page.getByText("1 picked")).toBeVisible();
  await page.getByRole("button", { name: "Build my journey" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Your seven stops" })).toBeVisible();
});

test("attending an event adds it to the journey", async ({ page }) => {
  await page.goto("/start");
  await page.getByRole("button", { name: "Get started" }).click();
  await page.getByRole("button", { name: "Start my journey" }).click();
  await page.getByRole("button", { name: /Not sure\? Start from/ }).click();
  await page.getByRole("button", { name: "Continue as a guest" }).click();
  await page.getByRole("button", { name: "Surprise me" }).click();
  await page.getByRole("button", { name: "Start the journey" }).click();
  await page.getByRole("link", { name: "Live events" }).click();
  const first = page.getByTestId("events").getByRole("listitem").first();
  await first.getByRole("button", { name: "Attend" }).click();
  await expect(first.getByRole("button", { name: "Attending" })).toBeVisible();
  await page.getByRole("link", { name: "Journey" }).click();
  await page.getByRole("button", { name: /Your full journey/ }).click();
  await expect(
    page
      .getByTestId("timeline")
      .getByText(/Live event/)
      .first(),
  ).toBeVisible();
});

test("project list and detail pages", async ({ page }) => {
  await page.goto("/projects");
  await expect(page.getByRole("heading", { name: "All 35 projects" })).toBeVisible();
  await page.getByRole("button", { name: "Sound and machines" }).click();
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(7);
  await page
    .getByRole("link", { name: /Miniverse|Teleconnections A/ })
    .first()
    .click();
  await expect(page.getByRole("link", { name: "Show on map" })).toBeVisible();
});

test("the postcard preview renders in demo mode", async ({ page, request }) => {
  const token = "0".repeat(24);
  await page.goto(`/postcard/${token}`);
  await expect(page.getByRole("heading", { name: "Greetings from Interpretations 2026" })).toBeVisible();
  const img = await request.get(`/postcard/${token}/card`);
  expect(img.headers()["content-type"]).toBe("image/png");
  expect((await request.get(`/postcard/${"1".repeat(24)}/card`)).status()).toBe(404);
});
