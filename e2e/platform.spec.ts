import { access } from "node:fs/promises";
import { expect, test } from "@playwright/test";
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
    const frame = page.getByRole("region", { name: `${site.labels.architecture}: ${study.title}` });
    const overflows = await frame.evaluate((element) => element.scrollWidth > element.clientWidth);
    expect(overflows).toBe(true);

    await frame.focus();
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => frame.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
  });
});
