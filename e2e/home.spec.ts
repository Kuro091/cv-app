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

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 1280, height: 800 },
  { width: 1024, height: 768 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
]) {
  test(`at ${viewport.width} the corgi and its bark never cover the statement or the station buttons`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    const start = page.getByRole("region", { name: "Start" });
    const corgi = start.getByRole("button", { name: corgiName });
    await expect(corgi).toBeInViewport({ ratio: 1 });

    await corgi.click();
    const bubble = page.getByText("Woof!").and(page.locator("[aria-hidden='true']"));
    await expect(bubble).toBeVisible();

    const corgiParts = await Promise.all([corgi.boundingBox(), bubble.boundingBox()]);
    const taken = await Promise.all(
      [
        statementTiles(page),
        start.getByRole("link", { name: "Book a call" }),
        start.getByRole("link", { name: "Download résumé" }),
      ].map((element) => element.boundingBox()),
    );
    for (const part of corgiParts) {
      for (const box of taken) {
        if (part && box) expect(overlaps(part, box)).toBe(false);
      }
    }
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
