import { expect, test } from "@playwright/test";

test("map page shows the flat plan first and can switch to 3D", async ({ page }) => {
  await page.goto("/map");
  await expect(page.getByRole("heading", { name: "Campus map" })).toBeAttached();
  const flat = page.getByRole("img", { name: /Campus plan/ });
  const to2d = page.getByRole("button", { name: "2D", exact: true });
  if (await page.getByRole("group", { name: "Map view" }).isVisible()) {
    // With WebGL the 3D campus loads behind the plan and takes over.
    await expect(page.getByTestId("map-3d")).toBeVisible({ timeout: 15_000 });
    await to2d.click();
  }
  await expect(flat).toBeVisible();
});

test("360 walk-through opens with a placeholder", async ({ page }) => {
  await page.goto("/map");
  await page.getByLabel("Open a 360° walk-through").selectOption("rizq-corridors");
  const dialog = page.getByRole("dialog", { name: "RIZQ corridors" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText("Placeholder until the footage arrives")).toBeVisible();
  await dialog.getByRole("button", { name: "3D scan" }).click();
  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(dialog).toBeHidden();
});

test("the map shows where you are, following your last badge", async ({ page }) => {
  await page.goto("/map");
  await expect(page.getByTestId("here-status")).toContainText("You are here:");
  await page.goto("/t/demo-12");
  await expect(page.getByTestId("badge-result")).toHaveAttribute("data-status", "collected");
  await page.goto("/map");
  await expect(page.getByTestId("here-status")).toContainText("at Project 12");
  // The pin is a label in the 3D scene, which can take over 5 s to mount on CI's software renderer.
  await expect(page.getByTestId("you-are-here").first()).toBeVisible({ timeout: 15_000 });
});
