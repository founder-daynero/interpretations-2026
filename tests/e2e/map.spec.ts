import { expect, test, type Page } from "@playwright/test";

/**
 * Waits until the map has settled: the 3D campus, or the flat plan on a browser without WebGL.
 * A tap made while the 3D campus mounts can be lost, which made the street view tests flaky.
 */
async function settled(page: Page) {
  await expect(page.getByRole("heading", { name: "Campus map" })).toBeAttached();
  await expect(page.getByTestId("map-3d").or(page.getByRole("img", { name: /Campus plan/ }))).toBeVisible({
    timeout: 20_000,
  });
}

test("the map switches between the 3D campus and the 2D plan, with floors on the plan", async ({ page }) => {
  await page.goto("/map?to=p10");
  await settled(page);
  const views = page.getByRole("group", { name: "Map view" });
  // Without WebGL there is only the plan, and no switch.
  if (!(await views.isVisible())) {
    await expect(page.getByRole("img", { name: /Campus plan/ })).toBeVisible();
    return;
  }
  await views.getByRole("button", { name: "2D", exact: true }).click();
  const plan = page.getByRole("img", { name: /Campus plan/ });
  await expect(plan).toBeVisible();
  await page.getByRole("group", { name: "Floor" }).getByRole("button", { name: "Floor 2" }).click();
  await expect(plan).toHaveAttribute("aria-label", /Showing floor 2/);
  // The steps are always out, so the current step is drawn on the plan.
  await expect(page.getByTestId("active-leg")).toBeAttached();
  await views.getByRole("button", { name: "3D", exact: true }).click();
  await expect(page.getByTestId("map-3d").or(page.getByTestId("map-loading"))).toBeVisible();
});

test("the destination sits beside the steps, which swipe without opening anything", async ({ page }) => {
  await page.goto("/map?to=p10");
  await settled(page);
  await expect(page.getByTestId("step-destination")).toContainText("Ghost of a Garden");
  await expect(page.getByTestId("step-destination")).toContainText("1 of");
  await page.getByRole("list", { name: /Steps, swipe/ }).press("ArrowRight");
  await expect(page.getByTestId("step-destination")).toContainText("2 of");
  await expect(page.getByRole("button", { name: "See this step" })).toBeVisible();
});

test("the location pill recentres, changes and zooms out to the campus", async ({ page }) => {
  await page.goto("/map");
  await page.evaluate(() =>
    localStorage.setItem("interp26-visitor", JSON.stringify({ version: 1, gate: "rooh", onboarded: true })),
  );
  await page.reload();
  await settled(page);
  await expect(page.getByTestId("here-status")).toContainText("Rooh reception");
  await expect(page.getByRole("button", { name: "Campus", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Change", exact: true }).click();
  await expect(page.getByTestId("here-picker")).toBeVisible();
  await expect(page.getByRole("button", { name: "Whole campus" })).toHaveCount(0);
});

test("street view opens at the current step, with a guide to the project", async ({ page }) => {
  await page.goto("/map?to=p10");
  await settled(page);
  const sv = page.getByRole("dialog", { name: "Street view" });
  await expect(async () => {
    if (!(await sv.isVisible())) {
      await page.getByRole("button", { name: "See this step" }).click();
    }
    await expect(sv).toBeVisible({ timeout: 3000 });
  }).toPass({ timeout: 20_000 });
  // It opens where step 1 starts, the walk out of the reception.
  await expect(sv.getByTestId("sv-here")).toContainText("You are here:");
  await sv.getByLabel("Find a project").selectOption("p10");
  await expect(sv.getByTestId("sv-guide")).toContainText("Ghost of a Garden");
  // A route in steps, not a straight line: it crosses the courtyard and goes in by the door.
  await expect(sv.getByTestId("sv-steps")).toContainText(/courtyard/i);
  await sv.getByRole("button", { name: "Back to the map" }).click();
  await expect(sv).toBeHidden();
});

test("street view opens in the building and floor you picked", async ({ page }) => {
  await page.goto("/map");
  await settled(page);
  // Retry until the page has hydrated and the pick opens the building's panel.
  await expect(async () => {
    await page.getByTestId("find-box").fill("RAS");
    await page.getByRole("option", { name: "RAS", exact: true }).click();
    await expect(page.getByTestId("floor-chips")).toBeVisible({ timeout: 1000 });
  }).toPass();
  // Every floor is listed; the ones with no footage are there but can't be picked.
  const chips = page.getByTestId("floor-chips");
  await expect(chips.getByRole("button")).toHaveCount(6);
  await expect(chips.getByRole("button", { name: "Floor 3, no footage yet" })).toBeDisabled();
  await chips.getByRole("button", { name: "Ground floor", exact: true }).click();
  const sv = page.getByRole("dialog", { name: "Street view" });
  await expect(sv.getByTestId("sv-here")).toContainText("You are here: RAS, ground floor");
});

test("tapping a building on the map goes straight to its ground floor in 360 view", async ({ page }) => {
  await page.goto("/map");
  await settled(page);
  const views = page.getByRole("group", { name: "Map view" });
  if (await views.isVisible()) await views.getByRole("button", { name: "2D", exact: true }).click();
  await page.getByRole("group", { name: "Floor" }).getByRole("button", { name: "Ground floor" }).click();
  // The tap bubbles up to the building; no floor picker comes between.
  await page.getByTestId("rooms-RAS").dispatchEvent("click");
  const sv = page.getByRole("dialog", { name: "Street view" });
  await expect(sv.getByTestId("sv-here")).toContainText("You are here: RAS, ground floor");
  await expect(page.getByTestId("floor-chips")).toHaveCount(0);
});

test("the 2D map opens each block into its rooms on the floor you pick", async ({ page }) => {
  await page.goto("/map?to=p10");
  await settled(page);
  const views = page.getByRole("group", { name: "Map view" });
  if (await views.isVisible()) await views.getByRole("button", { name: "2D", exact: true }).click();
  await expect(page.getByRole("img", { name: /Campus plan/ })).toBeVisible();
  const floors = page.getByRole("group", { name: "Floor" });
  await floors.getByRole("button", { name: "Floor 4" }).click();
  // RAQS and RAS have sheets for the 4th floor, the rest don't.
  const raqs = page.getByTestId("rooms-RAQS");
  await expect(raqs).toHaveAttribute("aria-label", /403 Faculty room/);
  await expect(raqs.locator("[data-lit]")).toHaveCount(1);
  await expect(page.getByTestId("rooms-RTA")).toHaveCount(0);
  // Every block has its ground floor.
  await floors.getByRole("button", { name: "Ground floor" }).click();
  for (const id of ["RTA", "RAQS", "RAS", "RANG", "ROOH", "RAAH", "RIZQ"]) {
    await expect(page.getByTestId(`rooms-${id}`)).toBeAttached();
  }
  await expect(page.getByTestId("rooms-RTA")).toHaveAttribute("aria-label", /003 Community kitchen/);
});

test("the map shows where you are, following your last badge", async ({ page }) => {
  await page.goto("/map");
  // Nothing scanned or picked yet: everyone comes in at the Rooh reception, so the route starts there.
  await expect(page.getByTestId("here-status")).toContainText("Rooh reception");
  await page.goto("/t/demo-12");
  await expect(page.getByTestId("badge-result")).toHaveAttribute("data-status", "collected");
  await page.goto("/map");
  await expect(page.getByTestId("here-status")).toContainText("Project 12");
  // The pin is a label in the 3D scene, which can take over 5 s to mount on CI's software renderer.
  await expect(page.getByTestId("you-are-here").first()).toBeVisible({ timeout: 15_000 });
});

test("Show on map stands a sign on the project's own spot", async ({ page }) => {
  await page.goto("/map?to=p10");
  await settled(page);
  // A sign on the 3D campus, or on the flat plan where there is no WebGL.
  const sign = (await page.getByTestId("map-3d").isVisible())
    ? page.getByTestId("map-destination")
    : page.getByTestId("map-pointer").filter({ hasText: "Ghost of a Garden" });
  // The 3D scene loads lazily and draws slowly on CI's software renderer.
  await expect(sign.first()).toBeVisible({ timeout: 20_000 });
});

test("the 3D map says to tap on the courtyard, and the hint opens its 360° walk", async ({ page }) => {
  await page.goto("/map");
  await settled(page);
  // Only the 3D campus has the lawn to tap; the flat plan has no hint.
  if (!(await page.getByTestId("map-3d").isVisible())) {
    await expect(page.getByTestId("tap-courtyard")).toHaveCount(0);
    return;
  }
  const hint = page.getByRole("button", { name: /Tap on the courtyard/ });
  await expect(hint).toBeVisible();
  await hint.click();
  await expect(page.getByRole("dialog", { name: "Street view" })).toBeVisible();
});
