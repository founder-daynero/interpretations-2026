import { expect, test } from "@playwright/test";

test("home page lists the 35 projects", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Interpretations 2026" })).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveCount(35);
});
