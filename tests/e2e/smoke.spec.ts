import { expect, test, type Page } from "@playwright/test";

/** The sign-in step of the welcome: these tests carry on without an email. */
async function skipSignIn(page: Page) {
  await page.getByRole("button", { name: "Skip, no email needed" }).click();
}

/** Taps disciplines on the picker by name, then "Show my route". */
async function pickInterests(page: Page, question: string, names: string[]) {
  await expect(page.getByRole("heading", { name: question })).toBeVisible();
  for (const name of names) {
    const chip = page.getByRole("button", { name: new RegExp(`^${name}`) });
    await chip.click();
    await expect(chip).toHaveAttribute("aria-pressed", "true");
  }
  await page.getByRole("button", { name: names.length ? "Show my route" : "Show me a mix" }).click();
}

test("a gate link reaches the map in four taps and builds a seven-stop journey", async ({ page }) => {
  await page.goto("/g/rooh");
  await expect(page.getByRole("heading", { name: /Which exhibition/ })).toBeVisible();
  // Tap 1: which exhibition. Tap 2: who. Tap 3: one or more disciplines. Tap 4: show the route.
  await page.getByRole("button", { name: /^Interim/ }).click();
  await page.getByRole("button", { name: "Guest", exact: true }).click();
  await skipSignIn(page);
  await pickInterests(page, "What would you like to see?", ["Sound & Machine", "Climate & Ecology"]);

  await expect(page).toHaveURL(/\/map$/);
  // The scanned gate is where the route starts, so the map doesn't ask.
  await expect(page.getByTestId("here-status")).not.toContainText("Where are you?");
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
  // Dots under the card show there are more stops; a dot or an arrow moves between them too.
  const dots = page.getByTestId("stop-dots");
  await expect(dots.getByRole("button", { name: /^Stop \d of 7$/ })).toHaveCount(7);
  await expect(dots.getByRole("button", { name: "Stop 3 of 7" })).toHaveAttribute("aria-current", "step");
  await dots.getByRole("button", { name: "Next stop" }).click();
  await expect(region).toHaveAttribute("aria-label", /4 of 7/);
  await dots.getByRole("button", { name: "Stop 7 of 7" }).click();
  await expect(region).toHaveAttribute("aria-label", /7 of 7/);
  await expect(dots.getByRole("button", { name: "Next stop" })).toBeDisabled();
});

test("the picker says how many projects the chosen disciplines cover", async ({ page }) => {
  await page.goto("/start");
  await page.getByRole("button", { name: /^Interim/ }).click();
  await page.getByRole("button", { name: "Learner", exact: true }).click();
  await page.getByRole("button", { name: "No thanks, just the guide" }).click();
  await skipSignIn(page);
  await expect(page.getByText("Nothing picked? You’ll get a mix across every field.")).toBeVisible();
  await page.getByRole("button", { name: /^Speculative Worlds/ }).click();
  await expect(page.getByText(/^\d+ of 35 projects match$/)).toBeVisible();
  await expect(page.getByTestId("show-route")).toHaveText("Show my route");
});

test("a guest goes through disciplines to the map", async ({ page }) => {
  await page.goto("/g/rooh");
  await page.getByRole("button", { name: /^Interim/ }).click();
  await page.getByRole("button", { name: "Guest", exact: true }).click();
  await skipSignIn(page);
  await pickInterests(page, "What would you like to see?", ["Performance & Participation", "Manipulated Image Art"]);
  await expect(page).toHaveURL(/\/map$/);
  await page.getByRole("link", { name: "My plan" }).click();
  await expect(page.getByTestId("next-stop")).toBeVisible();
});

test("a Srishti parent finds their child's project and is taken to it on the map", async ({ page }) => {
  await page.goto("/g/rooh");
  await page.getByRole("button", { name: /^Interim/ }).click();
  await page.getByRole("button", { name: "Guest", exact: true }).click();
  await skipSignIn(page);
  await page.getByRole("button", { name: /Know someone exhibiting/ }).click();

  await page.getByRole("searchbox", { name: "Child's full name" }).fill("aadhithan karthik");
  await page.getByRole("button", { name: "Find", exact: true }).click();
  await expect(page.getByRole("heading", { name: /Aadhithan Karthik/ })).toBeVisible();
  await page.getByRole("button", { name: "Add to my route and continue" }).click();

  // Then journeys, like everyone else, with the child's project kept as the first stop.
  await expect(page.getByText(/is your first stop/)).toBeVisible();
  await pickInterests(page, "What draws you in?", ["Speculative Worlds"]);
  await expect(page).toHaveURL(/\/map\?to=p32$/);
  await page.getByRole("link", { name: "My plan", exact: true }).click();
  await expect(page.getByTestId("timeline").getByRole("listitem")).toHaveCount(7);
  await expect(page.getByTestId("timeline")).toContainText("Space Fish");
});

test("a misspelt child's name suggests close matches", async ({ page }) => {
  await page.goto("/start");
  await page.getByRole("button", { name: /^Interim/ }).click();
  await page.getByRole("button", { name: "Guest", exact: true }).click();
  await skipSignIn(page);
  await page.getByRole("button", { name: /Know someone exhibiting/ }).click();
  await page.getByRole("searchbox", { name: "Child's full name" }).fill("Aadhitan Karthik");
  await page.getByRole("button", { name: "Find", exact: true }).click();
  await expect(page.getByText(/No exact match/)).toBeVisible();
  await page.getByRole("button", { name: /Aadhithan Karthik/ }).click();
  await expect(page.getByRole("button", { name: "Add to my route and continue" })).toBeVisible();
});

test("back goes to the previous step, by button or by the phone's back gesture", async ({ page }) => {
  await page.goto("/start");
  const welcome = page.getByRole("dialog", { name: "Welcome" });
  await page.getByRole("button", { name: /^Interim/ }).click();
  await page.getByRole("button", { name: "Guest", exact: true }).click();
  await skipSignIn(page);
  await expect(page.getByRole("heading", { name: "What would you like to see?" })).toBeVisible();
  await page.getByRole("button", { name: /Know someone exhibiting/ }).click();
  await expect(page.getByRole("searchbox", { name: "Child's full name" })).toBeVisible();

  await welcome.getByRole("button", { name: "Back" }).first().click();
  await expect(page.getByRole("heading", { name: "What would you like to see?" })).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId("signin-step")).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { name: /Who.s visiting/ })).toBeVisible();
});

test("the header has no back button: the logo is the way to the opening screen", async ({ page }) => {
  await page.goto("/projects");
  await page.getByRole("tab", { name: "All projects" }).click();
  // A tile opens in place; its full page is one more tap.
  await page.getByRole("button", { name: /Space Fish/ }).click();
  await page.getByRole("link", { name: "Poster and more" }).click();
  await expect(page).toHaveURL(/\/projects\/32$/);
  const banner = page.getByRole("banner");
  await expect(banner.getByRole("button", { name: "Back" })).toHaveCount(0);
  await expect(banner.getByTestId("start-over")).toHaveCount(0);
  await banner.getByRole("link", { name: /Interpretations 2026/ }).click();
  await expect(page).toHaveURL(/\/start$/);
});

test("disciplines can be picked with the keyboard", async ({ page }) => {
  await page.goto("/start");
  await page.getByRole("button", { name: /^Interim/ }).click();
  await page.getByRole("button", { name: "Learner", exact: true }).click();
  await page.getByRole("button", { name: "No thanks, just the guide" }).click();
  await skipSignIn(page);
  await page.getByRole("button", { name: /^Sound & Machine/ }).focus();
  await page.keyboard.press("Space");
  await expect(page.getByRole("button", { name: /^Sound & Machine/ })).toHaveAttribute("aria-pressed", "true");
  await page.getByTestId("show-route").focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/map$/);
});

test("attending an event adds it to the journey", async ({ page }) => {
  await page.goto("/g/rooh");
  await page.getByRole("button", { name: /^Interim/ }).click();
  await page.getByRole("button", { name: "Learner", exact: true }).click();
  await page.getByRole("button", { name: "No thanks, just the guide" }).click();
  await skipSignIn(page);
  await page.getByRole("button", { name: "Show me a mix" }).click();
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
  // All projects comes first and is open by default; By journey is the second tab.
  await expect(page.getByRole("tab")).toHaveText(["All projects", "By journey"]);
  await expect(page.getByRole("tab", { name: "All projects" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("heading", { name: "Projects", exact: true })).toBeVisible();
  const main = page.getByRole("main");
  const grid = page.getByTestId("project-grid");
  await expect(grid.getByRole("listitem")).toHaveCount(35);
  // Discipline chips narrow the grid; the search box also matches the words people search for.
  await main.getByRole("button", { name: /^Sound & Machine/ }).click();
  await expect(main.getByText(/^\d+ of 35 projects$/)).toBeVisible();
  const narrowed = await grid.getByRole("listitem").count();
  expect(narrowed).toBeLessThan(35);
  await main.getByRole("button", { name: "Clear filters" }).click();
  await expect(grid.getByRole("listitem")).toHaveCount(35);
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

test("a project page carries its class brief, and the facilitator's name finds it", async ({ page }) => {
  await page.goto("/projects/30");
  // The wall title differs from the sign-up title, so the page says what to look for on the sign.
  await expect(page.getByText("On the wall as")).toContainText("Residue");
  const brief = page.getByRole("region", { name: "Class brief" });
  await expect(brief.getByRole("heading", { name: "About the project" })).toBeVisible();
  await expect(brief.getByRole("heading", { name: "Facilitated by" })).toBeVisible();
  await expect(brief.getByText("Sruti Visweswaran", { exact: true })).toBeVisible();
  await expect(brief.getByRole("list", { name: "Keywords" }).getByRole("listitem").first()).toBeVisible();
  await brief.getByText("How it came together").click();
  // Two facilitators on one project are both credited.
  await page.goto("/projects/33");
  await expect(page.getByRole("region", { name: "Class brief" })).toContainText("Savinaya M S");
  await expect(page.getByRole("region", { name: "Class brief" })).toContainText("Veena Krishnakumar");
  // A project with no brief yet just shows the way there.
  await page.goto("/projects/11");
  await expect(page.getByRole("link", { name: "Show on map" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Class brief" })).toHaveCount(0);
  // Searching a facilitator's name finds their project.
  await page.goto("/projects");
  await page.getByRole("tab", { name: "All projects" }).click();
  await page.getByRole("main").getByRole("searchbox").fill("Visweswaran");
  await expect(page.getByTestId("project-grid").getByRole("listitem")).toHaveCount(1);
});

test("the postcard preview renders in demo mode", async ({ page, request }) => {
  const token = "0".repeat(24);
  await page.goto(`/postcard/${token}`);
  // The sample visit: Asha saw seven projects at Interim and met four of the mascots.
  await expect(page.getByRole("heading", { name: "You got around, Asha!" })).toBeVisible();
  await expect(page.getByText(/You saw 7 projects across \d+ buildings? at Interim and met 4 mascots/)).toBeVisible();
  // It arrives in an envelope; a tap opens it and the card flips over to the note on the back.
  await page.getByTestId("envelope").click();
  await expect(page.getByTestId("flip-card")).toBeVisible();
  await page.getByTestId("flip-card").click();
  await expect(page.getByTestId("flip-card")).toHaveAttribute("aria-pressed", "true");
  // Each mascot says which project it is from.
  await page.getByTestId("mascot").first().click();
  // The first mascot is one the sample visitor met in person.
  await expect(page.getByText(/We met! I.m from Project/)).toBeVisible();
  const img = await request.get(`/postcard/${token}/card`);
  expect(img.headers()["content-type"]).toBe("image/png");
  const story = await request.get(`/postcard/${token}/card?format=story`);
  expect(story.headers()["content-type"]).toBe("image/png");
  // The email version is gone: postcards are only on the site.
  expect((await request.get(`/postcard/${token}/email`)).status()).toBe(404);
  expect((await request.get(`/postcard/${"1".repeat(24)}/card`)).status()).toBe(404);
});

test("a first-time visitor can skip every question and still get a plan", async ({ page }) => {
  await page.goto("/start");
  await page.getByRole("button", { name: "Skip, just show me the map" }).click();
  await expect(page).toHaveURL(/\/map$/);
  // No gate scanned and none picked: they came in at the Rooh reception, the only entrance.
  await expect(page.getByTestId("here-status")).toContainText("Rooh reception");
  await page.getByRole("link", { name: "My plan", exact: true }).click();
  await expect(page.getByTestId("timeline").getByRole("listitem")).toHaveCount(7);
});

test("every main section is one tap away in plain words", async ({ page }) => {
  await page.goto("/projects");
  const nav = page.getByRole("navigation", { name: "Sections" });
  // Badges are off for this exhibition: four tabs for everyone.
  await expect(nav.getByRole("link")).toHaveText(["Map", "My plan", "Projects", "Events"]);
});

test("the logo returns to the welcome without losing the plan", async ({ page }) => {
  await page.goto("/start");
  await page.getByRole("button", { name: /^Interim/ }).click();
  await page.getByRole("button", { name: "Learner", exact: true }).click();
  await page.getByRole("button", { name: "No thanks, just the guide" }).click();
  await skipSignIn(page);
  await page.getByRole("button", { name: "Show me a mix" }).click();
  await expect(page).toHaveURL(/\/map/);
  const banner = page.getByRole("banner");
  await page.getByRole("navigation", { name: "Sections" }).getByRole("link", { name: "Projects" }).click();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(banner.getByRole("button", { name: "Back" })).toHaveCount(0);

  // The logo opens the welcome; its back (or "Back to my plan") leaves the plan as it was.
  await banner.getByTestId("logo-home").click();
  const welcome = page.getByRole("dialog", { name: "Welcome" });
  await expect(welcome.getByRole("heading", { name: /Which exhibition/ })).toBeVisible();
  await welcome.getByRole("button", { name: "Back", exact: true }).click();
  await expect(page).toHaveURL(/\/projects$/);
  await page.goto("/");
  await expect(page.getByTestId("timeline").getByRole("listitem")).toHaveCount(7);
});

test("opened fresh, the logo on the plan goes to the welcome", async ({ page }) => {
  await page.goto("/start");
  await page.getByRole("button", { name: /^Interim/ }).click();
  await page.getByRole("button", { name: "Learner", exact: true }).click();
  await page.getByRole("button", { name: "No thanks, just the guide" }).click();
  await skipSignIn(page);
  await page.getByRole("button", { name: "Show me a mix" }).click();
  await expect(page).toHaveURL(/\/map/);
  // A new tab on the plan, as from a bookmark: nothing earlier in this tab.
  const fresh = await page.context().newPage();
  await fresh.goto("/");
  await fresh.getByRole("banner").getByTestId("logo-home").click();
  await expect(fresh).toHaveURL(/\/start$/);
  await expect(
    fresh.getByRole("dialog", { name: "Welcome" }).getByRole("button", { name: "Back to my plan" }),
  ).toBeVisible();
});

test("a student sees the scrapbook page, and saying yes adds the Scrapbook tab", async ({ page }) => {
  await page.goto("/start");
  await page.getByRole("button", { name: /^Interim/ }).click();
  await page.getByRole("button", { name: "Learner", exact: true }).click();
  await expect(page.getByTestId("scrapbook-intro")).toBeVisible();
  await page.getByRole("button", { name: "Start my scrapbook" }).click();
  await skipSignIn(page);
  await page.getByRole("button", { name: "Show me a mix" }).click();
  await expect(page).toHaveURL(/\/map/);
  await expect(page.getByRole("navigation", { name: "Sections" }).getByRole("link")).toHaveText([
    "Map",
    "My plan",
    "Projects",
    "Scrapbook",
    "Events",
  ]);
  await page.goto("/scrapbook");
  await expect(page.getByRole("heading", { name: "My scrapbook" })).toBeVisible();
});

test("sign-in is in the header on every screen", async ({ page }) => {
  await page.goto("/projects");
  await page.getByRole("banner").getByTestId("sign-in").click();
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
});

test("all seven journeys show on the picker with their icons", async ({ page }) => {
  await page.goto("/start?step=interests");
  await expect(page.getByRole("list", { name: "Journeys" }).getByRole("listitem")).toHaveCount(7);
});

test("with badges off, My plan opens the postcard on the site and still links to sign-in", async ({ page }) => {
  await page.goto("/start");
  await page.getByRole("button", { name: "Skip, just show me the map" }).click();
  await expect(page).toHaveURL(/\/map$/);
  await page.getByRole("link", { name: "My plan", exact: true }).click();
  const end = page.getByTestId("postcard-link");
  await expect(end).not.toContainText(/email/i);
  await end.getByRole("button", { name: "See my postcard" }).click();
  // Demo mode has no database, so it opens the sample postcard.
  await expect(page).toHaveURL(/\/postcard\/0{24}$/);
  await expect(page.getByTestId("envelope")).toBeVisible();
  await page.goBack();
  await page.getByTestId("postcard-link").getByRole("link", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
});

test("the welcome asks which of the three exhibitions, then Guest or Learner", async ({ page }) => {
  await page.goto("/start");
  const shows = page.getByRole("group", { name: "I’m here for" });
  await expect(shows.getByRole("button")).toHaveCount(3);
  // No project counts on the cards.
  await expect(shows).not.toContainText(/projects|soon/i);
  await shows.getByRole("button", { name: /^Intersections/ }).click();
  await expect(page.getByRole("heading", { name: /Who.s visiting/ })).toBeVisible();
  // The show's name takes the logo's place.
  const welcome = page.getByRole("dialog", { name: "Welcome" });
  await expect(welcome.getByText("Intersections", { exact: true }).first()).toBeVisible();
  await expect(welcome.getByRole("img", { name: "Interpretations 2026" })).toHaveCount(0);
  const who = page.getByRole("group", { name: "I’m visiting as a" });
  await expect(who.getByRole("button")).toHaveText(["Guest", "Learner"]);
  // Back returns to the exhibitions.
  await welcome.getByRole("button", { name: "Back" }).click();
  await expect(page.getByRole("heading", { name: /Which exhibition/ })).toBeVisible();
});

test("each show's concept note opens short above Guest or Learner, and the other shows are a tap away", async ({
  page,
}) => {
  await page.goto("/start");
  await page
    .getByRole("group", { name: "I’m here for" })
    .getByRole("button", { name: /^Interim/ })
    .click();
  const more = page.getByRole("button", { name: "Read more" });
  await expect(more).toHaveAttribute("aria-expanded", "false");
  const note = page.locator("#concept-note");
  await expect(note).toContainText("Interim 2026 comes in a moment when around us, the ground is shifting");
  // Clamped to a few lines until Read more.
  const short = (await note.boundingBox())!.height;
  await more.click();
  await expect(page.getByRole("button", { name: "Read less" })).toHaveAttribute("aria-expanded", "true");
  expect((await note.boundingBox())!.height).toBeGreaterThan(short * 2);
  await expect(note).toContainText("ways of knowing.");
  await page.getByRole("button", { name: "Switch to Interlude" }).click();
  await expect(note).toContainText("2026 focuses on the idea of");
  await expect(page.getByRole("button", { name: "Read more" })).toBeVisible();
  await page.getByRole("button", { name: "Switch to Intersections" }).click();
  await expect(
    page.getByRole("dialog", { name: "Welcome" }).getByText("Intersections", { exact: true }).first(),
  ).toBeVisible();
});

test("Interlude visitors see only Interlude's projects", async ({ page }) => {
  await page.goto("/start");
  await page
    .getByRole("group", { name: "I’m here for" })
    .getByRole("button", { name: /^Interlude/ })
    .click();
  await expect(page.getByRole("heading", { name: /Who.s visiting/ })).toBeVisible();
  await page.goto("/projects");
  await page.getByRole("tab", { name: "All projects" }).click();
  const grid = page.getByTestId("project-grid");
  await expect(grid.getByRole("listitem")).toHaveCount(3);
  await expect(grid).toContainText("Psychological Liminality");
  await expect(grid).not.toContainText("Miniverse");
});

test("Interlude guests skip the journey screen and get a route through all three", async ({ page }) => {
  await page.goto("/start");
  await page
    .getByRole("group", { name: "I’m here for" })
    .getByRole("button", { name: /^Interlude/ })
    .click();
  await page.getByRole("group", { name: "I’m visiting as a" }).getByRole("button", { name: "Guest" }).click();
  await skipSignIn(page);
  await expect(page.getByText(/Choose your/)).toHaveCount(0);
  await expect(page).toHaveURL(/\/(map)?$/);
});

test("Intersections learners skip the scrapbook and the interests, and go straight to the map", async ({ page }) => {
  await page.goto("/start");
  await page
    .getByRole("group", { name: "I’m here for" })
    .getByRole("button", { name: /^Intersections/ })
    .click();
  await page.getByRole("group", { name: "I’m visiting as a" }).getByRole("button", { name: "Learner" }).click();
  await skipSignIn(page);
  await expect(page).toHaveURL(/\/map/);
  await expect(page.getByText(/scrapbook/i)).toHaveCount(0);
  await expect(page.getByRole("heading", { name: /Choose your/ })).toHaveCount(0);
});

test("By journey lists each journey's projects", async ({ page }) => {
  await page.goto("/projects");
  await page.getByRole("tab", { name: "By journey" }).click();
  const strands = page.getByTestId("cluster-strands");
  await expect(strands.getByRole("heading", { level: 2 })).toHaveCount(7);
  const sound = strands.getByRole("region", { name: "Sound & Machine" });
  await expect(sound).toContainText("Imagine, a Sound");
  await sound.getByRole("link", { name: /Imagine, a Sound/ }).click();
  await expect(page).toHaveURL(/\/projects\/30$/);
});

test("the welcome has a sign-in step, and skipping it needs no email", async ({ page }) => {
  await page.goto("/start");
  await page.getByRole("button", { name: /^Interim/ }).click();
  await page.getByRole("button", { name: "Guest", exact: true }).click();
  const step = page.getByTestId("signin-step");
  await expect(step.getByRole("heading", { name: /Keep it/ })).toBeVisible();
  await expect(step.getByLabel("Your email")).toBeVisible();
  await skipSignIn(page);
  await expect(page.getByRole("heading", { name: "What would you like to see?" })).toBeVisible();
  // Back from the journeys returns to it.
  await page.getByRole("dialog", { name: "Welcome" }).getByRole("button", { name: "Back" }).first().click();
  await expect(step).toBeVisible();
});

test("the branding crew's QR earns Behind the scenes, not an exhibit badge", async ({ page }) => {
  await page.goto("/scrapbook");
  await expect(page.getByRole("heading", { name: "Behind the scenes" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Journey's end" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Completionist" })).toBeVisible();
  await expect(page.getByText("Hype crew")).toHaveCount(0);
  await expect(page.getByText(/0 of 34 badges/)).toBeVisible();
});

test("a visitor can mark a stop as done without a badge, and undo it", async ({ page }) => {
  await page.goto("/start");
  await page.getByRole("button", { name: "Skip, just show me the map" }).click();
  await page.getByRole("link", { name: "My plan", exact: true }).click();
  const card = page.getByTestId("next-stop");
  const first = await card.locator("h3").innerText();
  // Where it is, in plain sight on the card.
  await expect(card.getByTestId("stop-location")).toContainText(/RAS|RAQS|RANG|RIZQ|ROOH|RAAH|RTA/);
  await expect(card.getByTestId("mark-done")).toHaveText("Mark as done");
  await card.getByTestId("mark-done").click();
  // The button confirms the tap before the next stop slides in.
  await expect(card.getByTestId("mark-done")).toHaveText("✓Done, I’ve seen it");
  await expect(page.getByText("1 of 7 seen")).toBeVisible();
  await expect(page.getByTestId("next-stop").locator("h3")).not.toHaveText(first);
  // The next stop is in the building they just left.
  await expect(page.getByTestId("here-chip")).not.toContainText("Rooh reception");
  await page.getByRole("button", { name: /^Not done yet/ }).click();
  await expect(page.getByText("0 of 7 seen")).toBeVisible();
});

test("an added event gives an in-site reminder under the bell", async ({ page }) => {
  // 8 minutes before the first seeded event (11:30 on 18 December).
  await page.clock.setFixedTime(new Date("2026-12-18T11:22:00+05:30"));
  await page.goto("/live");
  await page.getByTestId("events").getByRole("button", { name: "Add to my plan" }).first().click();
  await expect(page.getByTestId("notice-banner")).toContainText("starts in 8 min");
  await expect(page.getByTestId("notifications")).toHaveAccessibleName("Notifications, 1 new");
  await page.getByTestId("notifications").click();
  await expect(page.getByTestId("notifications-panel")).toContainText("starts in 8 min");
  await expect(page.getByTestId("notifications")).toHaveAccessibleName("Notifications");
});
