import { access } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { caseStudies } from "../src/content/case-studies";
import { site } from "../src/content/site";

for (const study of caseStudies) {
  test(`${study.slug} is prerendered and reached from its departure row`, async ({ page }) => {
    await access(new URL(`../dist/client/work/${study.slug}/index.html`, import.meta.url));

    await page.goto("/");
    await page
      .getByRole("region", { name: site.labels.departures })
      .getByRole("link", { name: new RegExp(study.title) })
      .click();

    await expect(page).toHaveURL(new RegExp(`/work/${study.slug}$`));
    await expect(page.getByRole("heading", { level: 1, name: study.title })).toBeVisible();
  });
}

test("a platform page loads at its canonical address without a redirect", async ({ page }) => {
  const response = await page.goto(`/work/${caseStudies[0].slug}`);

  expect(response?.request().redirectedFrom()).toBeNull();
  await expect(page).toHaveURL(new RegExp(`/work/${caseStudies[0].slug}$`));
});

test("back to departures lands on the departures board", async ({ page }) => {
  await page.goto(`/work/${caseStudies[0].slug}`);

  await page.getByRole("link", { name: site.labels.backToDepartures }).click();

  await expect(page).toHaveURL("/#departures");
  await expect(page.locator("#departures")).toBeInViewport();
});

test("an unknown platform shows the not found page", async ({ page }) => {
  const response = await page.goto("/work/no-such-platform");

  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: site.labels.notFound })).toBeVisible();
});

const architectureSection = (page: Page) =>
  page.getByRole("region", { name: site.labels.architecture, exact: true });

test("the architecture scene draws on a canvas once scrolled to", async ({ page }) => {
  const [study] = caseStudies;
  await page.goto(`/work/${study.slug}`);

  const section = architectureSection(page);
  await section.scrollIntoViewIfNeeded();

  await expect(section.locator("canvas")).toBeVisible();
  await expect(
    section.getByRole("img", { name: `${site.labels.architectureDrawing}: ${study.title}` }),
  ).toHaveCount(0);
});

test("keyboard focus passes over the architecture scene", async ({ page }) => {
  await page.goto(`/work/${caseStudies[0].slug}`);
  const scene = architectureSection(page).getByTestId("architecture-scene");
  await expect(scene.locator("canvas")).toBeVisible();

  await page.getByRole("link", { name: site.labels.home }).focus();
  const backToDepartures = page.getByRole("link", { name: site.labels.backToDepartures });
  await expect(async () => {
    await page.keyboard.press("Tab");
    expect(await scene.evaluate((element) => element.contains(document.activeElement))).toBe(false);
    await expect(backToDepartures).toBeFocused({ timeout: 0 });
  }).toPass({ timeout: 5_000 });
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the architecture scene still shows", async ({ page }) => {
    await page.goto(`/work/${caseStudies[0].slug}`);

    await expect(architectureSection(page).locator("canvas")).toBeVisible();
  });
});

test.describe("at 390 by 844", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the page never scrolls sideways around the architecture scene", async ({ page }) => {
    await page.goto(`/work/${caseStudies[0].slug}`);
    await expect(architectureSection(page).locator("canvas")).toBeVisible();

    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      390,
    );
  });
});

test.describe("without WebGL", { tag: "@no-webgl" }, () => {
  test("the platform shows the architecture drawing in place of the scene", async ({ page }) => {
    const [study] = caseStudies;
    await page.goto(`/work/${study.slug}`);
    expect(
      await page.evaluate(() => document.createElement("canvas").getContext("webgl2")),
    ).toBeNull();

    const section = architectureSection(page);
    await expect(
      section.getByRole("img", { name: `${site.labels.architectureDrawing}: ${study.title}` }),
    ).toBeVisible();
    await expect(section.locator("canvas")).toHaveCount(0);
  });

  test.describe("at 390 by 844", () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test("the page never scrolls sideways; the drawing scrolls inside its frame by keyboard", async ({
      page,
    }) => {
      const [study] = caseStudies;
      await page.goto(`/work/${study.slug}`);

      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        390,
      );
      const frame = page.getByRole("region", {
        name: `${site.labels.architecture}: ${study.title}`,
      });
      const overflows = await frame.evaluate(
        (element) => element.scrollWidth > element.clientWidth,
      );
      expect(overflows).toBe(true);

      await frame.focus();
      await page.keyboard.press("ArrowRight");
      await expect.poll(() => frame.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
    });
  });
});
