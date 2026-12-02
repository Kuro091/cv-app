import { expect, test, type Locator, type Page } from "@playwright/test";
import { caseStudies } from "../src/content/case-studies";
import { profile } from "../src/content/profile";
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

async function expectInside(page: Page, box: Box) {
  const { width, height } = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    height: document.documentElement.clientHeight,
  }));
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

async function settledBox(page: Page) {
  await expect(corgi(page)).toHaveAttribute("data-state", /idle|watching|petted/);
  return boxOf(corgi(page));
}

const statement = (page: Page) => page.locator("p", { hasText: profile.statement });

// Where each element's text is drawn, not its whole row.
function textBoxes(elements: Element[]) {
  return elements.map((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const { x, y, width, height } = range.getBoundingClientRect();
    return { x, y, width, height };
  });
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
        if (path !== "/resume") {
          taken.push(page.getByRole("navigation", { name: site.labels.sectionMenu }));
        }
        for (const element of taken) expect(overlaps(box, await boxOf(element))).toBe(false);
      });
    }

    test("on the first screen it keeps clear of the name, the statement, both actions and the now boarding row", async ({
      page,
    }) => {
      await page.goto("/");
      const nowBoarding = page.getByRole("link", { name: /Now boarding/i });
      const taken = [
        ...(await Promise.all(
          [
            page.getByRole("img", { name: profile.name }),
            statement(page),
            page.getByRole("link", { name: site.labels.bookCall }).first(),
            page.getByRole("link", { name: site.labels.downloadResume }),
          ].map(boxOf),
        )),
        ...(await nowBoarding.locator("span").evaluateAll(textBoxes)),
      ];

      for (const box of taken) expect(overlaps(await boxOf(corgi(page)), box)).toBe(false);
    });

    test("dropped on the statement, it settles clear of it, inside the window", async ({
      page,
    }) => {
      await page.goto("/");
      const words = await boxOf(statement(page));

      await carry(page, { x: words.x + words.width / 2, y: words.y + words.height / 2 });

      const box = await settledBox(page);
      expect(overlaps(box, await boxOf(statement(page)))).toBe(false);
      await expectInside(page, box);
    });
  });
}

test.describe("on a platform page at 1440", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("dropped mid-page it settles beside the text, clear of the menu, and is remembered", async ({
    page,
  }) => {
    await page.goto(platform);

    await carry(page, { x: 700, y: 720 });

    const box = await settledBox(page);
    await expectInside(page, box);
    const menu = await boxOf(page.getByRole("navigation", { name: site.labels.sectionMenu }));
    expect(overlaps(box, menu)).toBe(false);
    const text = await boxOf(page.getByRole("heading", { level: 2, name: site.labels.whatItDoes }));
    expect(box.x).toBeGreaterThanOrEqual(text.x + text.width);

    await page.goto("/resume");
    await expect.poll(async () => (await boxOf(corgi(page))).y).toBeCloseTo(box.y, 0);
  });

  test("dropped on a section heading it sits there while the section is read, and comes back once it is passed", async ({
    page,
  }) => {
    await page.goto(platform);
    const heading = page.getByRole("heading", { level: 2, name: site.labels.whatItDoes });
    const target = await boxOf(heading);

    await carry(page, { x: target.x + 60, y: target.y + target.height / 2 });

    const section = page.getByRole("region", { name: site.labels.whatItDoes });
    const seated = section.getByRole("button", { name: site.labels.corgiName });
    await expect(seated).toBeVisible();
    await expect(corgi(page)).toHaveAttribute("data-state", "idle");

    await heading.evaluate((element) =>
      window.scrollBy({ top: element.getBoundingClientRect().bottom + 200, behavior: "instant" }),
    );
    await expect(heading).not.toBeInViewport();
    await expect(section).toBeInViewport();
    await page.waitForTimeout(300);
    await expect(seated).toHaveCount(1);

    await section.evaluate((element) =>
      window.scrollBy({ top: element.getBoundingClientRect().bottom + 50, behavior: "instant" }),
    );

    await expect(seated).toHaveCount(0);
    await expect(corgi(page)).toBeInViewport({ ratio: 1 });
  });

  test("it can never be carried out of the window", async ({ page }) => {
    await page.goto(platform);
    const from = await boxOf(corgi(page));
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();

    await page.mouse.move(1500, 1000, { steps: 8 });

    await expectInside(page, await boxOf(corgi(page)));
    await page.mouse.up();
  });

  test("after the window shrinks it is still inside it", async ({ page }) => {
    await page.goto(platform);
    await carry(page, { x: 1300, y: 150 });
    await settledBox(page);

    await page.setViewportSize({ width: 800, height: 500 });

    await expect
      .poll(async () => {
        const box = await boxOf(corgi(page));
        return box.x + box.width <= 800 && box.y + box.height <= 500;
      })
      .toBe(true);
  });
});

for (const width of [375, 390, 414]) {
  test(`at ${width} a seated corgi never covers its heading's text`, async ({ page }) => {
    await page.setViewportSize({ width, height: 812 });
    await page.goto("/");

    for (const label of [
      site.labels.departures,
      site.labels.earlierBoards,
      site.labels.sideProjects,
      site.labels.credentials,
      site.labels.contact,
    ]) {
      // Back at the top the last seat's section is out of view, so the corgi is parked and in reach.
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      await expect(corgi(page)).toBeInViewport({ ratio: 1 });
      await expect(corgi(page)).toHaveAttribute("data-state", "idle");
      const heading = page.getByRole("heading", { level: 2, name: label });
      await heading.evaluate((element) =>
        element.scrollIntoView({ block: "center", behavior: "instant" }),
      );
      const target = await boxOf(heading);
      await carry(page, { x: target.x + 40, y: target.y + target.height / 2 });
      const seated = page
        .getByRole("region", { name: label })
        .getByRole("button", { name: site.labels.corgiName });
      await expect(seated).toBeVisible();
      await expect(corgi(page)).toHaveAttribute("data-state", "idle");

      const [text] = await heading.evaluateAll(textBoxes);
      expect(overlaps(await boxOf(seated), text), label).toBe(false);
    }
  });
}

test("keyboard moves keep focus on the corgi, also into and out of a seat", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await corgi(page).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(ticketLink(page, site.labels.earlierBoards)).toBeFocused();

  await page.keyboard.press("Enter");

  const earlier = page.getByRole("region", { name: site.labels.earlierBoards });
  await expect(earlier.getByRole("button", { name: site.labels.corgiName })).toBeFocused({
    timeout: 6000,
  });
  await page.keyboard.press("ArrowUp");
  await expect(earlier.getByRole("button", { name: site.labels.corgiName })).toHaveCount(0);
  await expect(corgi(page)).toBeFocused();
});

test("at 1440 the open ticket stops short of the statement and the now boarding row", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");

  await corgi(page).click();

  const paper = page.locator("[data-ticket-paper]");
  await expect(paper).toHaveCSS("clip-path", "none");
  const words = await statement(page).locator("[aria-hidden='true'] > span").all();
  const nowBoarding = await page
    .getByRole("link", { name: /Now boarding/i })
    .locator("span")
    .evaluateAll(textBoxes);
  const ticket = await boxOf(paper);
  for (const word of words) expect(overlaps(ticket, await boxOf(word))).toBe(false);
  for (const text of nowBoarding) expect(overlaps(ticket, text)).toBe(false);
});

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 1280, height: 800 },
  { width: 1366, height: 720 },
]) {
  test(`at ${viewport.width} by ${viewport.height} the open ticket shows every line without scrolling`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");

    await corgi(page).click();

    const body = page.locator("[data-ticket-body]");
    await expect(page.locator("[data-ticket-paper]")).toHaveCSS("clip-path", "none");
    expect(await body.evaluate((element) => element.scrollHeight <= element.clientHeight)).toBe(
      true,
    );
    await expectInside(page, await boxOf(page.locator("[data-ticket-paper]")));
  });
}

test("a section chosen by keyboard does not pull focus to the corgi on the next page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await corgi(page).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(ticketLink(page, site.labels.departures)).toBeFocused();
  await page.keyboard.press("Enter");
  const departures = page.getByRole("region", { name: site.labels.departures });
  await expect(departures.getByRole("button", { name: site.labels.corgiName })).toBeFocused({
    timeout: 6000,
  });

  await page.keyboard.press("Tab");
  await expect(departures.getByRole("link").first()).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(new RegExp(`/work/${study.slug}$`));
  await expect(page.getByRole("heading", { level: 1, name: study.title })).toBeVisible();
  await page.waitForTimeout(300);
  await expect(corgi(page)).not.toBeFocused();
});

test("arrow keys move it along its side, Shift takes larger steps, and left crosses over", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/resume");
  await corgi(page).focus();
  const start = await boxOf(corgi(page));

  await page.keyboard.press("ArrowUp");
  const step = start.y - (await settledBox(page)).y;
  await page.keyboard.press("Shift+ArrowUp");
  const largeStep = start.y - step - (await settledBox(page)).y;
  await page.keyboard.press("ArrowLeft");
  const crossed = await settledBox(page);

  expect(step).toBeGreaterThan(20);
  expect(largeStep).toBeGreaterThan(step * 2);
  expect(crossed.x).toBeLessThan(start.x);
  await expect(corgi(page)).toBeFocused();
});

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

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`choosing Departures on the ticket of a platform page sends it to sit by that heading (${reducedMotion})`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    await page.goto(platform);
    await corgi(page).click();

    await ticketLink(page, site.labels.departures).click();

    await expect(page).toHaveURL("/#departures");
    const departures = page.getByRole("region", { name: site.labels.departures });
    await expect(departures.getByRole("button", { name: site.labels.corgiName })).toBeInViewport({
      timeout: 6000,
    });
  });
}

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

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
