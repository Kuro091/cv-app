import { expect, test, type Locator, type Page } from "@playwright/test";
import { caseStudies } from "../src/content/case-studies";
import { site } from "../src/content/site";

const [study] = caseStudies;
const platform = `/work/${study.slug}`;
const pages = ["/", "/resume", platform];

const corgi = (page: Page) => page.getByRole("button", { name: site.labels.corgiName });
const ticketLink = (page: Page, name: string) =>
  page.locator("[data-ticket-paper]").getByRole("link", { name });

type Box = { x: number; y: number; width: number; height: number };

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("Expected a visible element");
  return box;
}

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

async function windowSize(page: Page) {
  return page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    height: document.documentElement.clientHeight,
  }));
}

async function expectInside(page: Page, box: Box) {
  const { width, height } = await windowSize(page);
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(width);
  expect(box.y + box.height).toBeLessThanOrEqual(height);
}

// Carries the corgi by its middle to a point in the window and lets go there.
async function carry(page: Page, to: { x: number; y: number }) {
  const from = await boxOf(corgi(page));
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 12 });
  await page.mouse.up();
}

// Home is 8px in from the right edge and from the bottom.
async function expectAtHome(page: Page, timeout = 5000) {
  await expect(async () => {
    const { width, height } = await windowSize(page);
    const box = await boxOf(corgi(page));
    expect(Math.abs(box.x + box.width - (width - 8))).toBeLessThanOrEqual(1);
    expect(Math.abs(box.y + box.height - (height - 8))).toBeLessThanOrEqual(1);
  }).toPass({ timeout });
}

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
  { width: 375, height: 812 },
  { width: 360, height: 780 },
]) {
  test.describe(`at ${viewport.width} by ${viewport.height}`, () => {
    test.use({ viewport });

    for (const path of pages) {
      test(`${path} has the corgi in view, clear of the station bar and the section menu`, async ({
        page,
      }) => {
        await page.goto(path);
        const box = await boxOf(corgi(page));

        await expectInside(page, box);
        const taken = [page.getByRole("navigation", { name: site.labels.stationBar })];
        if (path !== "/resume" && viewport.width >= 768) {
          taken.push(page.getByRole("navigation", { name: site.labels.sectionMenu }));
        }
        for (const element of taken) expect(overlaps(box, await boxOf(element))).toBe(false);
      });
    }
  });
}

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]) {
  test.describe(`at home at ${viewport.width} by ${viewport.height}`, () => {
    test.use({ viewport });

    test("it rests in the bottom-right corner after load and halfway down the page", async ({
      page,
    }) => {
      await page.goto("/");
      await expectAtHome(page);

      await page.evaluate(() =>
        window.scrollTo({ top: document.documentElement.scrollHeight / 2, behavior: "instant" }),
      );

      await expectAtHome(page);
    });

    test("dragged to the top-left, it lands there, then comes back to the corner", async ({
      page,
    }) => {
      await page.goto("/");

      await carry(page, { x: 80, y: 160 });
      const releasedAt = Date.now();

      const dropped = await boxOf(corgi(page));
      expect(dropped.x).toBeLessThan(viewport.width / 2);
      expect(dropped.y).toBeLessThan(viewport.height / 2);
      await expect(corgi(page)).toHaveAttribute("data-state", "travelling");
      await expectAtHome(page, 4000 - (Date.now() - releasedAt));
      await expect(corgi(page)).toHaveAttribute("data-state", /idle|watching|petted/);
    });

    test("choosing a section on the ticket leaves it in the corner", async ({ page }) => {
      await page.goto(platform);
      await corgi(page).click();

      await ticketLink(page, site.labels.departures).click();

      await expect(page).toHaveURL("/#departures");
      await expect(page.locator("[data-ticket-paper]")).toHaveCount(0);
      await expectAtHome(page);
    });
  });
}

test.describe("on a platform page at 1440", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("it can never be carried out of the window", async ({ page }) => {
    await page.goto(platform);
    const from = await boxOf(corgi(page));
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();

    await page.mouse.move(1500, 1000, { steps: 8 });

    await expectInside(page, await boxOf(corgi(page)));
    await page.mouse.up();
  });

  test("after the window shrinks it is home in the new corner", async ({ page }) => {
    await page.goto(platform);
    await expectAtHome(page);

    await page.setViewportSize({ width: 800, height: 500 });

    await expectAtHome(page);
  });
});

for (const [viewport, textSize] of [
  [{ width: 1440, height: 900 }, "16px"],
  [{ width: 1280, height: 800 }, "16px"],
  [{ width: 1366, height: 720 }, "16px"],
  [{ width: 390, height: 844 }, "16px"],
  [{ width: 1440, height: 900 }, "20px"],
] as const) {
  test(`at ${viewport.width} by ${viewport.height} with ${textSize} text the open ticket shows every line without scrolling`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await page.evaluate((size) => {
      document.documentElement.style.fontSize = size;
    }, textSize);

    await corgi(page).click();

    const body = page.locator("[data-ticket-body]");
    await expect(page.locator("[data-ticket-paper]")).toHaveCSS("clip-path", "none");
    expect(await body.evaluate((element) => element.scrollHeight <= element.clientHeight)).toBe(
      true,
    );
    await expectInside(page, await boxOf(page.locator("[data-ticket-paper]")));
  });
}

test("Tab reaches the corgi; Enter feeds out the ticket and Escape puts it away", async ({
  page,
}) => {
  await page.goto("/");

  for (let presses = 0; presses < 10; presses += 1) {
    await page.keyboard.press("Tab");
    if (await corgi(page).evaluate((button) => button === document.activeElement)) break;
  }
  await expect(corgi(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(corgi(page)).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Tab");
  await expect(ticketLink(page, site.labels.departures)).toBeFocused();

  await page.keyboard.press("Escape");

  await expect(corgi(page)).toHaveAttribute("aria-expanded", "false");
  await expect(corgi(page)).toBeFocused();
  await expect(page.locator("[data-ticket-paper]")).toHaveCount(0);
});

test("Do a trick on the ticket makes it bark", async ({ page }) => {
  await page.goto("/");
  await corgi(page).click();

  await page
    .locator("[data-ticket-paper]")
    .getByRole("button", { name: site.labels.corgiTrick })
    .click();

  await expect(page.getByRole("status")).toHaveText(site.labels.corgiBark);
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce", viewport: { width: 1440, height: 900 } });

  test("a dropped corgi is straight back in the corner without trotting", async ({ page }) => {
    await page.goto("/");

    // Every state the corgi passes through is logged on the body.
    await corgi(page).evaluate((button) => {
      new MutationObserver(() => {
        document.body.dataset.corgiStates = `${document.body.dataset.corgiStates ?? ""} ${button.dataset.state}`;
      }).observe(button, { attributeFilter: ["data-state"] });
    });

    await carry(page, { x: 80, y: 160 });

    await expectAtHome(page, 500);
    const body = page.locator("body");
    await expect(body).toHaveAttribute("data-corgi-states", /carried/);
    await expect(body).not.toHaveAttribute("data-corgi-states", /landing|looking|travelling/);
  });

  test("the ticket is out at once, with nothing sliding", async ({ page }) => {
    await page.goto("/");

    await corgi(page).click();

    await expect(page.locator("[data-ticket-paper]")).toHaveCSS("clip-path", "none");
    await expect(page.locator("[data-ticket-paper]")).toHaveCSS("transform", "none");
  });
});

test("it eyes the résumé download and fetches it without holding up the download", async ({
  page,
}) => {
  await page.goto("/resume");
  const download = page.getByRole("link", { name: site.labels.downloadResume });

  await download.hover();
  await expect(corgi(page)).toHaveAttribute("data-state", "eyeing");
  const [file] = await Promise.all([page.waitForEvent("download"), download.click()]);

  expect(file.suggestedFilename()).toMatch(/\.pdf$/);
  await expect(corgi(page).locator("svg")).toHaveAttribute("data-pose", "fetch");
});

test("printing hides the corgi", async ({ page }) => {
  await page.goto("/resume");
  await expect(corgi(page)).toBeVisible();

  await page.emulateMedia({ media: "print" });

  await expect(corgi(page)).toBeHidden();
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("it is drawn small, with no label beside it, since its name says what it opens", async ({
    page,
  }) => {
    await page.goto("/");
    const box = await boxOf(corgi(page));

    expect(box.width).toBeLessThanOrEqual(56);
    await expect(corgi(page)).toHaveText("");
  });
});
