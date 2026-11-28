import { expect, test } from "@playwright/test";

test("a gate link starts onboarding and builds a 7-stop journey", async ({ page }) => {
  await page.goto("/g/rizq");
  await expect(page.getByRole("heading", { name: "Welcome to Interpretations" })).toBeVisible();
  await expect(page.getByLabel("You came in through")).toHaveValue("rizq");
  await page.getByRole("button", { name: "Pick your interests" }).click();

  await expect(page.getByText("something special lands in your inbox")).toBeVisible();
  await page.getByLabel("Your email").fill("Visitor@Example.com ");
  await page.getByRole("button", { name: "Continue with email" }).click();

  await expect(page.getByRole("heading", { name: "What are you into?" })).toBeVisible();
  for (const label of ["Favourite", "Like", "Skip", "Like", "Skip", "Like", "Skip", "Like"]) {
    await page.getByRole("button", { name: label, exact: true }).click();
    await page.waitForTimeout(250);
  }

  await expect(page.getByRole("heading", { name: "Your seven stops" })).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveCount(7);
  await page.getByRole("button", { name: "Start the journey" }).click();

  await expect(page.getByTestId("next-stop")).toBeVisible();
  await expect(page.getByTestId("timeline").getByRole("listitem")).toHaveCount(7);
});

test("keyboard swiping works", async ({ page }) => {
  await page.goto("/start");
  await page.getByRole("button", { name: "Pick your interests" }).click();
  await page.getByRole("button", { name: "Continue as a guest" }).click();
  for (const key of [
    "ArrowUp",
    "ArrowRight",
    "ArrowLeft",
    "ArrowRight",
    "ArrowLeft",
    "ArrowRight",
    "ArrowLeft",
    "ArrowRight",
  ]) {
    await page.keyboard.press(key);
    await page.waitForTimeout(250);
  }
  await expect(page.getByRole("heading", { name: "Your seven stops" })).toBeVisible();
});

test("attending an event adds it to the journey", async ({ page }) => {
  await page.goto("/start");
  await page.getByRole("button", { name: "Pick your interests" }).click();
  await page.getByRole("button", { name: "Continue as a guest" }).click();
  await page.getByRole("button", { name: "Build my journey anyway" }).isDisabled();
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(250);
  }
  await page.getByRole("button", { name: "Start the journey" }).click();
  await page.getByRole("link", { name: "Live" }).click();
  const first = page.getByTestId("events").getByRole("listitem").first();
  await first.getByRole("button", { name: "Attend" }).click();
  await expect(first.getByRole("button", { name: "Attending" })).toBeVisible();
  await page.getByRole("link", { name: "Journey" }).click();
  await expect(page.getByTestId("timeline").getByText("Live event")).toBeVisible();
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
