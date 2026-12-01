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

    // The row is a plain link, so the static file server adds its trailing slash.
    await expect(page).toHaveURL(new RegExp(`/work/${study.slug}/?$`));
    await expect(page.getByRole("heading", { level: 1, name: study.title })).toBeVisible();
  });
}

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

  test("the page never scrolls sideways; the drawing scrolls inside its frame", async ({
    page,
  }) => {
    await page.goto(`/work/${caseStudies[0].slug}`);

    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      390,
    );
    const frame = page.getByRole("img", { name: site.labels.architectureDrawing }).locator("..");
    const overflows = await frame.evaluate((element) => element.scrollWidth > element.clientWidth);
    expect(overflows).toBe(true);
  });
});
