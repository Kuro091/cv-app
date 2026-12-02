import { expect, test, type Locator, type Page } from "@playwright/test";
import { caseStudies } from "../src/content/case-studies";
import { features } from "../src/content/features";
import { profile } from "../src/content/profile";
import { site } from "../src/content/site";

const [study] = caseStudies;
const pages = ["/", "/resume", `/work/${study.slug}`];

const stationBar = (page: Page) => page.getByRole("navigation", { name: site.labels.stationBar });

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("Expected a visible element");
  return box;
}

type Box = Awaited<ReturnType<typeof boxOf>>;

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

for (const width of [1440, 390, 360]) {
  test.describe(`at ${width} wide`, () => {
    test.use({ viewport: { width, height: 800 } });

    for (const path of pages) {
      test(`${path} opens under a station bar that fits without sideways scroll`, async ({
        page,
      }) => {
        await page.goto(path);
        const bar = stationBar(page);
        const stops = [
          site.labels.departures,
          site.labels.resume,
          ...(features.informationDesk ? [site.labels.informationDesk] : []),
        ];

        await expect(bar.getByRole("link")).toHaveText(
          path === "/" ? stops : [profile.name, ...stops],
        );
        await expect(bar).toHaveCSS("font-size", width < 768 ? "14px" : "18px");
        const lastStop = await boxOf(bar.getByRole("link").last());
        expect(lastStop.x + lastStop.width).toBeLessThanOrEqual(width - 16);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
          width,
        );
      });
    }
  });
}

for (const width of [1440, 390]) {
  test(`at ${width} wide the station bar's first stop, the location on home and the name elsewhere, stands at one spot`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    const spots: number[] = [];
    for (const path of pages) {
      await page.goto(path);
      const first = path === "/" ? profile.location : profile.name;
      const stop = await boxOf(stationBar(page).getByText(first, { exact: true }));
      spots.push(stop.x);
    }

    expect(new Set(spots).size).toBe(1);
  });
}

for (const width of [1440, 390]) {
  for (const path of pages) {
    test(`at ${width} wide on ${path} the first Tab shows the skip link clear of the corgi, and Enter moves focus into the main content`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(path);
      const skip = page.getByRole("link", { name: site.labels.skipToContent });

      await page.keyboard.press("Tab");
      await expect(skip).toBeFocused();
      await expect(skip).toBeInViewport();
      const corgi = await boxOf(page.getByRole("button", { name: site.labels.corgiName }));
      expect(overlaps(await boxOf(skip), corgi)).toBe(false);

      await page.keyboard.press("Enter");
      await page.keyboard.press("Tab");
      await expect(page.locator("main :focus")).toHaveCount(1);
    });
  }
}

test("the station bar stays clear of the section menu and the corgi", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const bar = await boxOf(stationBar(page));
  const menu = await boxOf(page.getByRole("navigation", { name: site.labels.sectionMenu }));
  const corgi = await boxOf(page.getByRole("button", { name: site.labels.corgiName }));

  expect(overlaps(bar, menu)).toBe(false);
  expect(overlaps(bar, corgi)).toBe(false);
});

test("the departures stop on a platform leads to the departures board", async ({ page }) => {
  await page.goto(`/work/${study.slug}`);
  const departures = stationBar(page).getByRole("link", { name: site.labels.departures });
  await expect(departures).toHaveAttribute("aria-current", "true");

  await departures.click();

  await expect(page).toHaveURL("/#departures");
  await expect(page.locator("#departures")).toBeInViewport();
});

test("printing hides the station bar", async ({ page }) => {
  await page.goto("/resume");
  await page.emulateMedia({ media: "print" });

  await expect(stationBar(page)).toBeHidden();
});

test("printing shows section headings that never came into view", async ({ page }) => {
  await page.goto("/");
  await page.emulateMedia({ media: "print" });

  await expect(page.getByRole("heading", { level: 2, name: site.labels.contact })).toHaveCSS(
    "opacity",
    "1",
  );
});

test("the first platform heading shows at once instead of waiting to flap", async ({ page }) => {
  await page.goto(`/work/${study.slug}`);

  const heading = page.getByRole("heading", { level: 2, name: site.labels.whatItDoes });
  await expect(heading).not.toHaveAttribute("data-flap");
  await expect(heading).toHaveCSS("opacity", "1");
});

const contactHeading = (page: Page) =>
  page.getByRole("heading", { level: 2, name: site.labels.contact });

test("a section heading waits closed below the fold and flips open on view", async ({ page }) => {
  await page.goto("/");
  const heading = contactHeading(page);
  await expect(heading).toHaveAttribute("data-flap", "closed");
  await expect(heading).toHaveCSS("opacity", "0");

  await heading.scrollIntoViewIfNeeded();

  await expect(heading).toHaveAttribute("data-flap", "open");
  await expect(heading).toHaveCSS("opacity", "1");
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("section headings show at once and nothing flaps", async ({ page }) => {
    await page.goto("/");
    const heading = contactHeading(page);
    await expect(heading).toHaveCSS("opacity", "1");
    await expect(heading).toHaveCSS("animation-name", "none");

    const row = page
      .getByRole("region", { name: site.labels.departures })
      .getByRole("link")
      .first();
    await row.hover();
    await expect(row).toHaveCSS("transform", "none");
  });

  test("the platform sign is still on page open", async ({ page }) => {
    await page.goto(`/work/${study.slug}`);
    const sign = page
      .getByRole("main")
      .locator("header")
      .getByText(site.labels[study.status], { exact: true });

    await expect(sign).toBeVisible();
    await expect(
      sign.locator("xpath=ancestor::span[contains(@class, 'animate-flap-in')]"),
    ).toHaveCSS("animation-name", "none");
  });
});
