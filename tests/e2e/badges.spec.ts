import { expect, test } from "@playwright/test";

// Without Supabase env, /t/demo-<n> tokens stand in for real NFC tag tokens.
test("tapping a tag collects the badge once", async ({ page }) => {
  await page.goto("/t/demo-12");
  await expect(page.getByTestId("badge-result")).toHaveAttribute("data-status", "collected");
  await expect(page.getByRole("heading", { name: "Badge collected" })).toBeVisible();

  await page.goto("/t/demo-12");
  await expect(page.getByTestId("badge-result")).toHaveAttribute("data-status", "already");

  await page.goto("/scrapbook");
  await expect(page.getByText("1 of 35 badges")).toBeVisible();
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

test("poster dialog opens from a project", async ({ page }) => {
  await page.goto("/projects/12");
  await page.getByRole("button", { name: "Share poster" }).click();
  const dialog = page.getByRole("dialog", { name: "Your poster" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "I've posted it" }).click();
  await expect(dialog.getByRole("status")).toContainText("Hype crew");
});

test("the poster downloads as a PNG", async ({ page }) => {
  await page.goto("/projects/12?share=1");
  const dialog = page.getByRole("dialog", { name: "Your poster" });
  const save = dialog.getByRole("button", { name: "Download" });
  await expect(save).toBeEnabled();
  const [file] = await Promise.all([page.waitForEvent("download"), save.click()]);
  expect(file.suggestedFilename()).toBe("interpretations-12.png");
});
