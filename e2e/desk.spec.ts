import { expect, test, type Locator, type Page } from "@playwright/test";
import { features } from "../src/content/features";
import { site } from "../src/content/site";

test.skip(!features.informationDesk, "The built site has the information desk switched off");

const answer = "Minh is building a construction console with a Laravel back end.";

function answerWith(page: Page, reply: { status: number; body: string }) {
  return page.route("/api/chat", (route) =>
    route.fulfill({ ...reply, contentType: "text/plain; charset=utf-8" }),
  );
}

const desk = (page: Page) => page.getByRole("dialog", { name: site.labels.informationDesk });
const questionBox = (page: Page) =>
  desk(page).getByRole("textbox", { name: site.labels.askPlaceholder });
const deskLink = (page: Page) =>
  page
    .getByRole("navigation", { name: site.labels.stationBar })
    .getByRole("link", { name: site.labels.informationDesk });

async function tabTo(page: Page, target: Locator) {
  for (let presses = 0; presses < 30; presses += 1) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((element) => element === document.activeElement)) return;
  }
  throw new Error("Tab never reached the target");
}

async function askFirstSuggestion(page: Page) {
  await page.goto("/");
  await deskLink(page).click();
  await desk(page).getByRole("button", { name: site.deskSuggestions[0] }).click();
}

for (const width of [1440, 390]) {
  test.describe(`at ${width} wide`, () => {
    test.use({ viewport: { width, height: 800 } });

    test("the keyboard alone opens the desk, asks, reads the answer and closes it", async ({
      page,
    }) => {
      await answerWith(page, { status: 200, body: answer });
      await page.goto("/");

      await tabTo(page, deskLink(page));
      await page.keyboard.press("Enter");
      await expect(questionBox(page)).toBeFocused();
      await page.keyboard.type("What is Minh building?");
      await page.keyboard.press("Enter");

      await expect(desk(page).getByText(answer)).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(desk(page)).toBeHidden();
      await expect(deskLink(page)).toBeFocused();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
    });
  });
}

test("a reply that ends with a desk line shows that line on its own", async ({ page }) => {
  await answerWith(page, {
    status: 200,
    body: `Minh builds back ends.\n\n${site.labels.deskDeclined}`,
  });

  await askFirstSuggestion(page);

  const reply = desk(page).getByText(site.labels.deskDeclined);
  await expect(reply).toBeVisible();
  expect(await reply.innerText()).toContain(`back ends.\n\n${site.labels.deskDeclined}`);
});

test("the board behind the open desk does not scroll under the wheel", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await deskLink(page).click();
  await expect(questionBox(page)).toBeFocused();

  await page.mouse.move(300, 450);
  // Scrolling would start within two frames of the wheel reaching the page, so that is when the position is read.
  await page.evaluate(() => {
    const mark = () => document.documentElement.setAttribute("data-wheeled", "");
    addEventListener("wheel", () => requestAnimationFrame(() => requestAnimationFrame(mark)), {
      once: true,
    });
  });
  await page.mouse.wheel(0, 1200);

  await expect(page.locator("html")).toHaveAttribute("data-wheeled");
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("a busy desk asks the visitor to try again shortly", async ({ page }) => {
  await answerWith(page, { status: 429, body: JSON.stringify({ error: "busy" }) });

  await askFirstSuggestion(page);

  await expect(desk(page).getByText(site.labels.deskBusy)).toBeVisible();
  await expect(questionBox(page)).toBeEnabled();
});

test("a refused request says the desk was cut off", async ({ page }) => {
  await answerWith(page, { status: 400, body: JSON.stringify({ error: "invalid" }) });

  await askFirstSuggestion(page);

  await expect(desk(page).getByText(site.labels.deskUnavailable)).toBeVisible();
});

test("the corgi's ticket opens the desk, and closing it hands focus back to the corgi", async ({
  page,
}) => {
  await page.goto("/");
  const corgi = page.getByRole("button", { name: site.labels.corgiName });

  await corgi.click();
  await page.getByRole("link", { name: site.labels.informationDesk }).last().click();
  await expect(questionBox(page)).toBeFocused();
  await page.keyboard.press("Escape");

  await expect(desk(page)).toBeHidden();
  await expect(corgi).toBeFocused();
});

test.describe("without scripts", () => {
  test.use({ javaScriptEnabled: false });

  test("the information desk link leads to the contact board", async ({ page }) => {
    await page.goto("/resume");

    await deskLink(page).click();

    await expect(page).toHaveURL(/\/#contact$/);
    await expect(page.locator("#contact")).toBeInViewport();
  });
});
