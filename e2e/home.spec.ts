import { expect, test, type Locator, type Page } from "@playwright/test";
import { lowestTextContrastOverLineMap } from "./line-map-contrast";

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
    await expect(page.getByRole("link", { name: "Book a call" }).first()).toBeInViewport();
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

  test("the now boarding row sits fully above the bottom bar", async ({ page }) => {
    await page.goto("/");
    const [row, bar] = await Promise.all(
      [
        page.getByRole("link", { name: /Now boarding/i }),
        page.getByRole("navigation", { name: "Sections" }),
      ].map((element) => element.boundingBox()),
    );

    expect(row && bar && row.y + row.height <= bar.y).toBe(true);
  });
});

for (const viewport of [
  { width: 390, height: 844 },
  { width: 360, height: 780 },
]) {
  test.describe(`bottom bar at ${viewport.width} by ${viewport.height}`, () => {
    test.use({ viewport });

    for (const [sectionId, label] of [
      ["earlier", "Earlier boards"],
      ["side-projects", "Side projects"],
    ]) {
      test(`every sign stays inside the gutters while ${label} is current`, async ({ page }) => {
        await page.goto("/");
        const menu = page.getByRole("navigation", { name: "Sections" });

        await page
          .locator(`#${sectionId}`)
          .evaluate((section) => section.scrollIntoView({ behavior: "instant" }));
        await expect(menu.getByRole("link", { name: label })).toHaveAttribute(
          "aria-current",
          "location",
        );

        const lastSignRight = await menu
          .getByRole("link")
          .last()
          .evaluate((sign) => sign.getBoundingClientRect().right);
        expect(lastSignRight).toBeLessThanOrEqual(viewport.width - 16);
      });
    }
  });
}

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the statement is readable at once and stays still", async ({ page }) => {
    await page.goto("/");
    const tiles = statementTiles(page);

    expect(await tiles.textContent()).toBe(tilesAtRest);
    await page.waitForTimeout(600);
    expect(await tiles.textContent()).toBe(tilesAtRest);
  });
});

const corgiName = "Station-master corgi";

function overlaps(a: Box, b: Box) {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

type Box = { x: number; y: number; width: number; height: number };

function expectApart(parts: (Box | null)[], others: (Box | null)[]) {
  for (const part of parts) {
    for (const box of others) {
      if (part && box) expect(overlaps(part, box)).toBe(false);
    }
  }
}

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 1280, height: 800 },
  { width: 1024, height: 768 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
]) {
  test(`at ${viewport.width} the portrait, the corgi and its bark never cover the statement, the station buttons or each other`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    const start = page.getByRole("region", { name: "Start" });
    const portrait = start.getByRole("img", { name: "Luu Cong Minh" });
    const corgi = start.getByRole("button", { name: corgiName });
    await expect(portrait).toBeInViewport({ ratio: 1 });
    await expect(corgi).toBeInViewport({ ratio: 1 });

    await corgi.click();
    const bubble = page.getByText("Woof!").and(page.locator("[aria-hidden='true']"));
    await expect(bubble).toBeVisible();

    const [portraitBox, corgiBox, bubbleBox] = await Promise.all(
      [portrait, corgi, bubble].map((element) => element.boundingBox()),
    );
    const taken = await Promise.all(
      [
        statementTiles(page),
        start.getByRole("link", { name: "Book a call" }),
        start.getByRole("link", { name: "Download résumé" }),
      ].map((element) => element.boundingBox()),
    );
    expectApart([corgiBox, bubbleBox], taken);
    expectApart([portraitBox], [...taken, corgiBox, bubbleBox]);
  });
}

// The blank top flap has folded away and the photo's lower flap lies over the blank one.
function photoShows(portrait: Locator) {
  return portrait.evaluate((photo) => {
    const { left, top, width, height } = photo.getBoundingClientRect();
    const middle = left + width / 2;
    const upperHalf = document.elementFromPoint(middle, top + height / 4);
    const lowerHalf = document.elementFromPoint(middle, top + (height * 3) / 4);
    return (
      upperHalf === photo && Boolean(lowerHalf?.closest("[data-testid=portrait-photo-bottom]"))
    );
  });
}

test("the portrait flips in on a blank flap and settles on the photo", async ({ page }) => {
  await page.goto("/");
  const portrait = page.getByRole("img", { name: "Luu Cong Minh" });

  await expect.poll(() => photoShows(portrait)).toBe(false);
  await expect.poll(() => photoShows(portrait)).toBe(true);
});

test.describe("with reduced motion, the portrait", () => {
  test.use({ reducedMotion: "reduce" });

  test("shows the photo at once and stays still", async ({ page }) => {
    await page.goto("/");
    const portrait = page.getByRole("img", { name: "Luu Cong Minh" });

    expect(await photoShows(portrait)).toBe(true);
    await page.waitForTimeout(1200);
    expect(await photoShows(portrait)).toBe(true);
  });
});

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]) {
  test(`at ${viewport.width} every text run on the first screen keeps 4.5:1 over the line map`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    const start = page.getByRole("region", { name: "Start" });

    const lowest = await lowestTextContrastOverLineMap(start, start.getByTestId("line-map"));
    expect(lowest.contrast, lowest.text).toBeGreaterThanOrEqual(4.5);
  });
}

test("Tab reaches the corgi and Enter makes it bark", async ({ page }) => {
  await page.goto("/");
  const corgi = page.getByRole("button", { name: corgiName });

  for (let presses = 0; presses < 10; presses += 1) {
    await page.keyboard.press("Tab");
    if (await corgi.evaluate((button) => button === document.activeElement)) break;
  }
  await expect(corgi).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(page.getByRole("status")).toHaveText("Woof!");
});

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`a menu jump sends the corgi to that section, where it stays (${reducedMotion})`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    await page.goto("/");
    const menu = page.getByRole("navigation", { name: "Sections" });

    await menu.getByRole("link", { name: "Contact" }).click();

    const contact = page.getByRole("region", { name: "Contact" });
    await expect(contact.getByRole("button", { name: corgiName })).toBeInViewport({
      timeout: 5000,
    });
    await expect(
      page.getByRole("region", { name: "Start" }).getByRole("button", { name: corgiName }),
    ).toHaveCount(0);
  });
}
