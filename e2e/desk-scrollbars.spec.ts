import { expect, test } from "@playwright/test";
import { features } from "../src/content/features";
import { site } from "../src/content/site";

test.skip(!features.informationDesk, "The built site has the information desk switched off");

// Playwright hides scrollbars by default, and hidden ones still reserve gutter space without drawing it.
test.use({
  launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] },
  viewport: { width: 1440, height: 900 },
});

test("with classic scrollbars, opening the desk does not shift the board sideways", async ({
  page,
}) => {
  await page.goto("/");
  const boardWidth = () => page.evaluate(() => document.body.getBoundingClientRect().width);
  const before = await boardWidth();

  await page
    .getByRole("navigation", { name: site.labels.stationBar })
    .getByRole("link", { name: site.labels.informationDesk })
    .click();
  await expect(page.getByRole("textbox", { name: site.labels.askPlaceholder })).toBeFocused();

  expect(await boardWidth()).toBe(before);
});
