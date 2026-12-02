import { expect, test, type Page } from "@playwright/test";

const statement = "I build systems that stay easy to change.";
const tilesAtRest = "IBUILDSYSTEMSTHATSTAYEASYTOCHANGE.";

function statementTiles(page: Page) {
  return page.locator("p", { hasText: statement }).locator("[aria-hidden='true']");
}

test.describe("at 1440 by 900", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("the first viewport holds the name, statement, both actions and the now boarding row", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page.getByRole("heading", { level: 1, name: "Luu Cong Minh" })).toBeInViewport();
    await expect(statementTiles(page)).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("link", { name: "Email me" }).first()).toBeInViewport();
    await expect(page.getByRole("link", { name: "Download résumé" })).toBeInViewport();
    await expect(page.getByRole("link", { name: /Now boarding/i })).toBeInViewport({ ratio: 1 });
  });

  test("Tab reaches the menu signs and Enter on Contact travels there", async ({ page }) => {
    await page.goto("/");
    const contactSign = page
      .getByRole("navigation", { name: "Sections" })
      .getByRole("link", { name: "Contact" });

    for (let presses = 0; presses < 20; presses += 1) {
      await page.keyboard.press("Tab");
      if (await contactSign.evaluate((sign) => sign === document.activeElement)) break;
    }
    await expect(contactSign).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(page.locator("#contact")).toBeInViewport();
    await expect(contactSign).toHaveAttribute("aria-current", "location");
  });
});

for (const viewport of [
  { width: 1366, height: 720 },
  { width: 1280, height: 720 },
  { width: 1500, height: 757 },
  { width: 1536, height: 864 },
  { width: 1920, height: 1080 },
]) {
  test(`at ${viewport.width} by ${viewport.height} the first viewport still ends on the now boarding row`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");

    await expect(statementTiles(page)).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("link", { name: "Email me" }).first()).toBeInViewport();
    await expect(page.getByRole("link", { name: /Now boarding/i })).toBeInViewport({ ratio: 1 });
  });
}

test.describe("at 390 by 844", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("nothing scrolls sideways and the statement wraps by word into more rows", async ({
    page,
  }) => {
    await page.goto("/");

    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      390,
    );
    const rowTops = await statementTiles(page)
      .locator(":scope > span > span")
      .evaluateAll((tiles) => new Set(tiles.map((tile) => tile.getBoundingClientRect().top)).size);
    expect(rowTops).toBeGreaterThanOrEqual(4);
  });

  test("there is no section menu, and the corgi rests clear of the now boarding row's text", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page.getByRole("navigation", { name: "Sections" })).toBeHidden();
    const corgi = await page
      .getByRole("button", { name: "Station-master corgi menu" })
      .boundingBox();
    if (!corgi) throw new Error("Expected the corgi in the window");
    const texts = await page
      .getByRole("link", { name: /Now boarding/i })
      .locator("span")
      .evaluateAll((spans) =>
        spans.map((span) => {
          const range = document.createRange();
          range.selectNodeContents(span);
          const { left, top, right, bottom } = range.getBoundingClientRect();
          return { left, top, right, bottom };
        }),
      );
    for (const text of texts) {
      const covered =
        text.left < corgi.x + corgi.width &&
        corgi.x < text.right &&
        text.top < corgi.y + corgi.height &&
        corgi.y < text.bottom;
      expect(covered).toBe(false);
    }
  });
});

for (const width of [768, 1024, 1280, 1440, 1920]) {
  test(`at ${width} wide the statement keeps three rows and stops clear of the section menu`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const words = statementTiles(page).locator(":scope > span > span");

    const tops = await words.evaluateAll(
      (groups) => new Set(groups.map((group) => group.getBoundingClientRect().top)).size,
    );
    expect(tops).toBe(3);
    const statementRight = await words.evaluateAll((groups) =>
      Math.max(...groups.map((group) => group.getBoundingClientRect().right)),
    );
    const menu = await page.getByRole("navigation", { name: "Sections" }).boundingBox();
    expect(menu && menu.x - statementRight).toBeGreaterThanOrEqual(24);
  });
}

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the statement is readable at once and stays still", async ({ page }) => {
    await page.clock.install();
    await page.goto("/");
    const tiles = statementTiles(page);

    expect(await tiles.textContent()).toBe(tilesAtRest);
    await page.clock.runFor(600);
    expect(await tiles.textContent()).toBe(tilesAtRest);
  });
});

test.describe("with JavaScript off", () => {
  test.use({ javaScriptEnabled: false });

  test("the statement shows in its tiles, the portrait beside the name, and no heading waits to flap in", async ({
    page,
  }) => {
    await page.goto("/");
    const firstLetter = statementTiles(page).locator("[class*='aspect-'] > span").first();

    await expect(statementTiles(page)).toHaveText(tilesAtRest);
    await expect(firstLetter).toHaveCSS("visibility", "visible");
    await expect(page.getByRole("img", { name: "Luu Cong Minh" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Departures" })).toHaveCSS(
      "opacity",
      "1",
    );
  });
});

test("the portrait is a plain photo with nothing laid over it", async ({ page }) => {
  await page.goto("/");
  const portrait = page.getByRole("img", { name: "Luu Cong Minh" });

  const onTop = await portrait.evaluate((photo) => {
    const { left, top, width, height } = photo.getBoundingClientRect();
    return [0.25, 0.5, 0.75].every(
      (share) => document.elementFromPoint(left + width / 2, top + height * share) === photo,
    );
  });
  expect(onTop).toBe(true);
});

test("with scripts on, the statement waits on blank flaps until they turn to its text", async ({
  page,
}) => {
  await page.route("**/*.js", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    await route.continue();
  });
  await page.goto("/", { waitUntil: "commit" });
  const firstLetter = statementTiles(page).locator("[class*='aspect-'] > span").first();

  await expect(firstLetter).toHaveCSS("visibility", "hidden");
  await expect(statementTiles(page)).toHaveText(tilesAtRest, { timeout: 6000 });
  await expect(firstLetter).toHaveCSS("visibility", "visible");
});
