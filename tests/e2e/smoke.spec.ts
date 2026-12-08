import { expect, test, type Page } from "@playwright/test";

/** Taps interests on the picker by name, then moves on to time and entrance. */
async function pickInterests(page: Page, question: string, names: string[]) {
  await expect(page.getByRole("heading", { name: question })).toBeVisible();
  for (const name of names) {
    const tile = page.getByRole("button", { name: new RegExp(`^${name}`) });
    await tile.click();
    await expect(tile).toHaveAttribute("aria-pressed", "true");
  }
  await page.getByRole("button", { name: "Continue" }).click();
}

test("a gate link starts onboarding and builds a journey that opens on the map", async ({ page }) => {
  await page.goto("/g/rizq");
  await expect(page.getByRole("heading", { name: "Welcome to Interpretations" })).toBeVisible();
  await page.getByRole("button", { name: "Get started" }).click();

  await expect(page.getByRole("heading", { name: /Who.s visiting/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Continue/ })).toBeDisabled();
  await page.getByRole("button", { name: "Parent", exact: true }).click();
  await page.getByRole("button", { name: /I’m thinking of Srishti for my child/ }).click();
  await page.getByRole("button", { name: "Continue as Future Srishti parent" }).click();

  await pickInterests(page, "What would you like to see?", ["Sound and machines", "Nature and climate"]);

  await page.getByRole("radio", { name: /Time to wander/ }).click();
  // The scanned gate is already the starting point.
  await expect(page.getByRole("combobox", { name: "Where are you starting?" })).toHaveValue("rizq");
  await page.getByRole("button", { name: "Find my route" }).click();

  await expect(page).toHaveURL(/\/map$/);
  await page.getByRole("link", { name: "My plan" }).click();
  await expect(page.getByTestId("next-stop")).toBeVisible();
  await expect(page.getByTestId("journey-here")).toBeVisible();
  // "You are at …" is a link that opens the map's "Where are you?" picker.
  await expect(page.getByTestId("here-chip")).toHaveAttribute("href", "/map?here=1");
  // The whole journey shows without a tap, in its own scroll box under the pinned destination.
  const timeline = page.getByTestId("timeline");
  await expect(timeline.getByRole("listitem")).toHaveCount(7);
  await expect(page.getByTestId("next-stop")).toContainText("Heading to");
  await expect(page.getByRole("link", { name: "See all 35 projects" })).toBeVisible();

  // The next stop's actions always show; only its details open and close.
  const card = page.getByTestId("next-stop");
  await expect(card.getByRole("link", { name: "Show on map" })).toBeVisible();
  await expect(card.getByRole("link", { name: "About it" })).toBeVisible();
  await card.getByRole("button", { expanded: false }).click();
  await expect(card.getByText(/^Project \d+,/)).toBeVisible();
  await card.getByRole("button", { expanded: true }).click();
  await expect(card.getByText(/^Project \d+,/)).toBeHidden();

  // The top box swipes sideways through the stops still to come.
  const carousel = page.getByTestId("stop-carousel");
  await expect(carousel.locator("li")).toHaveCount(7);
  const region = page.getByRole("region", { name: /Stops still to come/ });
  await expect(region).toHaveAttribute("aria-label", /1 of 7/);
  // Drag the card itself to the left, as a finger would.
  const box = (await region.boundingBox())!;
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width * 0.8, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.5, y, { steps: 6 });
  await page.mouse.move(box.x + box.width * 0.2, y, { steps: 6 });
  await page.mouse.up();
  await expect(region).toHaveAttribute("aria-label", /2 of 7/);
  await region.focus();
  await page.keyboard.press("ArrowRight");
  await expect(region).toHaveAttribute("aria-label", /3 of 7/);
  await expect(carousel.locator('li[aria-hidden="false"]')).toContainText("Stop 3 of 7");
});

test("the time picked sets the number of stops", async ({ page }) => {
  await page.goto("/g/rooh");
  await page.getByRole("button", { name: "Get started" }).click();
  await page.getByRole("button", { name: "Student", exact: true }).click();
  await page.getByRole("button", { name: /I study at another MAHE institute/ }).click();
  await page.getByRole("button", { name: "Continue as MAHE student" }).click();
  await page.getByRole("button", { name: "I’m open to anything" }).click();
  await page.getByRole("radio", { name: /A quick look/ }).click();
  await page.getByRole("button", { name: "Find my route" }).click();
  await expect(page).toHaveURL(/\/map$/);
  await page.getByRole("link", { name: "My plan" }).click();
  await expect(page.getByTestId("timeline").getByRole("listitem")).toHaveCount(3);
});

test("an industry professional goes through interests to the map", async ({ page }) => {
  await page.goto("/g/rooh");
  await page.getByRole("button", { name: "Get started" }).click();
  await page.getByRole("button", { name: "Industry professional", exact: true }).click();
  await expect(page.getByRole("button", { name: "Skip to the map" })).toHaveCount(0);
  await page.getByRole("button", { name: "Continue as Industry professional" }).click();
  await pickInterests(page, "Which fields are you scouting?", ["Sound and machines"]);
  await page.getByRole("button", { name: "Find my route" }).click();
  await expect(page).toHaveURL(/\/map$/);
  await page.getByRole("link", { name: "My plan" }).click();
  await expect(page.getByTestId("next-stop")).toBeVisible();
});

test("a Srishti parent finds their child's project and is taken to it on the map", async ({ page }) => {
  await page.goto("/g/rooh");
  await page.getByRole("button", { name: "Get started" }).click();
  await page.getByRole("button", { name: "Parent", exact: true }).click();
  await page.getByRole("button", { name: /My child studies at Srishti/ }).click();
  await page.getByRole("button", { name: /See my child’s project first/ }).click();
  await page.getByRole("button", { name: "Continue as Srishti parent" }).click();

  await page.getByRole("searchbox", { name: "Child's full name" }).fill("aadhithan karthik");
  await page.getByRole("button", { name: "Find", exact: true }).click();
  await expect(page.getByRole("heading", { name: /Aadhithan Karthik/ })).toBeVisible();
  await page.getByRole("button", { name: "Add to my route and continue" }).click();

  // Then interests, time and entrance, like everyone else, with the child's project kept on the route.
  await expect(page.getByText(/is on your route/)).toBeVisible();
  await pickInterests(page, "What draws you in?", ["Nature and climate"]);
  await page.getByRole("radio", { name: /A quick look/ }).click();
  await page.getByRole("button", { name: "Find my route" }).click();
  await expect(page).toHaveURL(/\/map\?to=p32$/);
  await page.getByRole("link", { name: "My plan", exact: true }).click();
  await expect(page.getByTestId("timeline").getByRole("listitem")).toHaveCount(3);
  await expect(page.getByTestId("timeline")).toContainText("Space Fish");
});

test("a misspelt child's name suggests close matches", async ({ page }) => {
  await page.goto("/start");
  await page.getByRole("button", { name: "Get started" }).click();
  await page.getByRole("button", { name: "Parent", exact: true }).click();
  await page.getByRole("button", { name: /My child studies at Srishti/ }).click();
  await page.getByRole("button", { name: /See my child’s project first/ }).click();
  await page.getByRole("button", { name: "Continue as Srishti parent" }).click();
  await page.getByRole("searchbox", { name: "Child's full name" }).fill("Aadhitan Karthik");
  await page.getByRole("button", { name: "Find", exact: true }).click();
  await expect(page.getByText(/No exact match/)).toBeVisible();
  await page.getByRole("button", { name: /Aadhithan Karthik/ }).click();
  await expect(page.getByRole("button", { name: "Add to my route and continue" })).toBeVisible();
});

test("back goes to the previous step, by button or by the phone's back gesture", async ({ page }) => {
  await page.goto("/start");
  const welcome = page.getByRole("dialog", { name: "Welcome" });
  await page.getByRole("button", { name: "Get started" }).click();
  await page.getByRole("button", { name: "Student", exact: true }).click();
  await page.getByRole("button", { name: /I’m thinking of joining Srishti/ }).click();
  await page.getByRole("button", { name: "Continue as Future Srishti student" }).click();
  await expect(page.getByRole("heading", { name: "What would you love to make?" })).toBeVisible();
  await page.getByRole("button", { name: "I’m open to anything" }).click();
  await expect(page.getByRole("heading", { name: /Make a little time for it/ })).toBeVisible();

  await welcome.getByRole("button", { name: "Back" }).click();
  await expect(page.getByRole("heading", { name: "What would you love to make?" })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { name: /Who.s visiting/ })).toBeVisible();
  await welcome.getByRole("button", { name: "Back" }).click();
  await expect(page.getByRole("heading", { name: "Welcome to Interpretations" })).toBeVisible();
});

test("screens below the main tabs have a back button", async ({ page }) => {
  await page.goto("/projects");
  // A tile opens in place; its full page is one more tap.
  await page.getByRole("button", { name: /Space Fish/ }).click();
  await page.getByRole("link", { name: "Poster and more" }).click();
  await expect(page).toHaveURL(/\/projects\/32$/);
  await page.getByRole("banner").getByRole("button", { name: "Back" }).click();
  await expect(page).toHaveURL(/\/projects$/);
});

test("interests can be picked with the keyboard", async ({ page }) => {
  await page.goto("/start");
  await page.getByRole("button", { name: "Get started" }).click();
  await page.getByRole("button", { name: "Skip this step" }).click();
  await expect(page.getByRole("button", { name: "Continue" })).toBeDisabled();
  await page.getByRole("button", { name: /^Sound and machines/ }).focus();
  await page.keyboard.press("Space");
  await expect(page.getByText("1 interest picked")).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: /Make a little time for it/ })).toBeVisible();
});

test("attending an event adds it to the journey", async ({ page }) => {
  await page.goto("/g/rooh");
  await page.getByRole("button", { name: "Get started" }).click();
  await page.getByRole("button", { name: "Skip this step" }).click();
  await page.getByRole("button", { name: "I’m open to anything" }).click();
  await page.getByRole("button", { name: "Find my route" }).click();
  await expect(page).toHaveURL(/\/map$/);
  await page.getByRole("link", { name: "Events", exact: true }).click();
  const first = page.getByTestId("events").getByRole("listitem").first();
  await first.getByRole("button", { name: "Add to my plan" }).click();
  await expect(first.getByRole("button", { name: "In my plan ✓" })).toBeVisible();
  await page.getByRole("link", { name: "My plan" }).click();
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
  // Tiles are grouped under the onboarding interests, each project once.
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { name: "Sound and machines" })).toBeVisible();
  await expect(main.getByRole("region").getByRole("listitem")).toHaveCount(35);
  // Tapping a tile opens its details in place, without leaving the page.
  const tile = main.getByRole("button", { name: /Miniverse/ });
  await tile.click();
  await expect(tile).toHaveAttribute("aria-expanded", "true");
  await expect(page).toHaveURL(/\/projects\/?$/);
  await expect(main.getByText("Miniatures, dioramas and automata")).toBeVisible();
  await main.getByRole("link", { name: "Poster and more" }).click();
  await expect(page).toHaveURL(/\/projects\/3$/);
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

test("a first-time visitor can skip every question and still get a plan", async ({ page }) => {
  await page.goto("/start");
  await page.getByRole("button", { name: "Skip the questions" }).click();
  await expect(page).toHaveURL(/\/map$/);
  // No gate scanned and none picked, so the map asks where they are rather than guessing a gate.
  await expect(page.getByTestId("here-status")).toContainText("Where are you?");
  await page.getByRole("link", { name: "My plan", exact: true }).click();
  await expect(page.getByTestId("timeline").getByRole("listitem")).toHaveCount(7);
});

test("every main section is one tap away in plain words", async ({ page }) => {
  await page.goto("/projects");
  const nav = page.getByRole("navigation", { name: "Sections" });
  // Badges are opt-in, so a visitor who has not said who they are sees four tabs.
  await expect(nav.getByRole("link")).toHaveText(["Map", "My plan", "Projects", "Events"]);
  await expect(page.getByRole("banner").getByRole("button", { name: "Back" })).toHaveCount(0);
});

test("badges stay hidden for parents until they switch them on", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() =>
    localStorage.setItem(
      "interp26-visitor",
      JSON.stringify({ version: 1, persona: "prospective-parent", onboarded: true, picks: ["p3", "p12", "p20"] }),
    ),
  );
  await page.reload();
  const nav = page.getByRole("navigation", { name: "Sections" });
  await expect(nav.getByRole("link", { name: "Badges" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Save/ })).toHaveCount(0);
  await page.getByText("Collect badges as you go").click();
  await expect(nav.getByRole("link")).toHaveText(["Map", "My plan", "Projects", "Badges", "Events"]);
});

test("students get badges from the start", async ({ page }) => {
  await page.goto("/projects");
  await page.evaluate(() =>
    localStorage.setItem("interp26-visitor", JSON.stringify({ version: 1, persona: "srishti-student" })),
  );
  await page.reload();
  await expect(page.getByRole("navigation", { name: "Sections" }).getByRole("link", { name: "Badges" })).toBeVisible();
});
