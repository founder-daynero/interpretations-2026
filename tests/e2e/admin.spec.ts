import { expect, test } from "@playwright/test";

// Without Supabase the dashboard opens in demo mode on seed data and refuses to save.
test("dashboard shows the fairness check", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.getByText("Demo mode")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Fairness check" })).toBeVisible();
  await expect(page.getByText("Passes.")).toBeVisible();
});

test("tags page has a QR code for every gate and project", async ({ page }) => {
  await page.goto("/admin/tags");
  // The Rooh entrance (the only gate in use), Interim's 35 projects, Interlude's three and Intersections' two spaces.
  await expect(page.locator("svg").filter({ has: page.locator("path") })).toHaveCount(1 + 35 + 3 + 2);
  await expect(page.getByText("/t/demo-12", { exact: false })).toBeVisible();
});

test("saving in demo mode explains why nothing changed", async ({ page }) => {
  await page.goto("/admin/events");
  await page.getByLabel("Title").first().fill("Test event");
  await page.getByRole("button", { name: "Publish event" }).click();
  await expect(page.getByRole("status")).toContainText("Demo mode");
});

test("campus settings and projects pages render", async ({ page }) => {
  await page.goto("/admin/campus");
  await expect(page.getByLabel("Metres per plan unit")).toHaveValue("2");
  await page.goto("/admin/projects");
  await expect(page.getByText("8 of 40 rooms are still unconfirmed")).toBeVisible();
});
