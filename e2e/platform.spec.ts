import { access } from "node:fs/promises";
import { expect, test, type Locator, type Page } from "@playwright/test";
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

type Rect = { left: number; right: number; top: number; bottom: number };

function plateLayout(scene: Element) {
  const rect = (element: Element) => {
    const { left, right, top, bottom } = element.getBoundingClientRect();
    return { left, right, top, bottom };
  };
  const plates = [...scene.querySelectorAll("[data-testid=scene-labels] span")];
  return {
    frame: rect(scene),
    plates: plates.map((plate) => ({ label: plate.textContent, ...rect(plate) })),
  };
}

const isInside = (box: Rect, frame: Rect) =>
  box.left >= frame.left &&
  box.right <= frame.right &&
  box.top >= frame.top &&
  box.bottom <= frame.bottom;

// Negative when the two overlap; otherwise the clear space between them on the axis that separates them.
const gapBetween = (a: Rect, b: Rect) =>
  Math.max(a.left - b.right, b.left - a.right, a.top - b.bottom, b.top - a.bottom);

async function sceneInView(page: Page) {
  const section = architectureSection(page);
  await section.scrollIntoViewIfNeeded();
  await expect(section.locator("canvas")).toBeVisible();
  return section;
}

for (const width of [1280, 390]) {
  test.describe(`in a short window ${width} wide`, () => {
    test.use({ viewport: { width, height: 320 } });

    test("the architecture scene loads only as its section nears the view, without moving the page", async ({
      page,
    }) => {
      const [study] = caseStudies;
      const sceneRequests: string[] = [];
      page.on("request", (request) => {
        if (request.url().includes("architecture-scene")) sceneRequests.push(request.url());
      });
      await page.goto(`/work/${study.slug}`, { waitUntil: "networkidle" });

      const section = architectureSection(page);
      await expect(
        section.getByRole("img", { name: `${site.labels.architectureDrawing}: ${study.title}` }),
      ).toBeVisible();
      expect(sceneRequests).toHaveLength(0);
      const heightWithDrawing = (await section.boundingBox())?.height;

      await sceneInView(page);

      await expect(
        section.getByRole("img", { name: `${site.labels.architectureScene}: ${study.title}` }),
      ).toBeVisible();
      await expect(
        section.getByRole("img", { name: `${site.labels.architectureDrawing}: ${study.title}` }),
      ).toHaveCount(0);
      expect(sceneRequests).not.toHaveLength(0);
      expect((await section.boundingBox())?.height).toBe(heightWithDrawing);
    });
  });
}

const drawingSelector = `svg[aria-label^="${site.labels.architectureDrawing}"]`;

test("the drawing holds the frame until the scene has drawn, then gives way to it", async ({
  page,
}) => {
  await page.goto(`/work/${caseStudies[0].slug}`);
  // Samples every frame until the scene reports it has drawn.
  const samples = page.evaluate(
    (drawing) =>
      new Promise<{ canvas: boolean; drawn: boolean; drawingShows: boolean }[]>((resolve) => {
        const seen: { canvas: boolean; drawn: boolean; drawingShows: boolean }[] = [];
        const sample = () => {
          const shown = document.querySelector(drawing);
          const moment = {
            canvas: document.querySelector("[data-testid=architecture-scene] canvas") !== null,
            drawn: document.querySelector("[data-testid=architecture-scene][data-drawn]") !== null,
            drawingShows: shown?.checkVisibility({ opacityProperty: true }) ?? false,
          };
          seen.push(moment);
          if (moment.drawn) resolve(seen);
          else requestAnimationFrame(sample);
        };
        requestAnimationFrame(sample);
      }),
    drawingSelector,
  );
  await architectureSection(page).evaluate((section) =>
    section.scrollIntoView({ behavior: "instant" }),
  );

  const seen = await samples;
  expect(seen.some((moment) => moment.canvas)).toBe(true);
  expect(seen.filter((moment) => !moment.drawn).every((moment) => moment.drawingShows)).toBe(true);
  await expect(page.getByTestId("architecture-scene")).toHaveAttribute("data-drawn");
  await expect(page.locator(drawingSelector)).not.toBeVisible();
});

async function wheelOver(page: Page, frame: Locator) {
  await frame.evaluate((element) =>
    element.scrollIntoView({ block: "center", behavior: "instant" }),
  );
  const box = await frame.boundingBox();
  if (!box) throw new Error("Expected the frame on screen");
  const before = await page.evaluate(() => window.scrollY);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, 300);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before + 200);
}

const edgeLabels = {
  request: site.labels.edgeRequest,
  message: site.labels.edgeMessage,
  stream: site.labels.edgeStream,
};

for (const slug of ["driver-tablet-app", "faceless-studio"]) {
  test(`the ${slug} scene's legend lists only the tracks its architecture uses`, async ({
    page,
  }) => {
    const study = caseStudies.find((candidate) => candidate.slug === slug);
    if (!study) throw new Error(`No case study ${slug}`);
    await page.goto(`/work/${slug}`);
    const section = await sceneInView(page);
    await expect(section.getByTestId("architecture-scene")).toHaveAttribute("data-drawn");

    const figure = section
      .getByRole("figure")
      .filter({ has: page.getByTestId("architecture-scene") });
    const listed = await figure.getByRole("list").first().getByRole("listitem").allTextContents();
    const used = [...new Set(study.architecture.edges.map((edge) => edgeLabels[edge.kind]))];
    expect(listed.toSorted()).toEqual(used.toSorted());
  });
}

const lineColour = (page: Page) =>
  page.locator("main").evaluate((main) => getComputedStyle(main).getPropertyValue("--line").trim());

// Read from a screenshot: a WebGL canvas's own pixels are gone once the frame is shown.
async function scenePixelsOf(page: Page, colour: string): Promise<number> {
  const shot = await page.getByTestId("architecture-scene").screenshot();
  return page.evaluate(
    async ({ png, colour }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${png}`;
      await image.decode();
      const canvas = new OffscreenCanvas(image.width, image.height);
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Expected a 2D context");
      context.drawImage(image, 0, 0);
      const { data } = context.getImageData(0, 0, image.width, image.height);
      const wanted = [1, 3, 5].map((at) => Number.parseInt(colour.slice(at, at + 2), 16));
      let matches = 0;
      for (let at = 0; at < data.length; at += 4) {
        if (wanted.every((value, channel) => Math.abs(data[at + channel] - value) <= 6))
          matches += 1;
      }
      return matches;
    },
    { png: shot.toString("base64"), colour },
  );
}

test("the next platform's scene runs on its own line colour", async ({ page }) => {
  await page.goto(`/work/${caseStudies[0].slug}`);
  await expect((await sceneInView(page)).getByTestId("architecture-scene")).toHaveAttribute(
    "data-drawn",
  );
  const firstLine = await lineColour(page);

  await page.getByRole("link", { name: new RegExp(site.labels.nextDeparture) }).click();
  await expect(page).toHaveURL(new RegExp(`/work/${caseStudies[1].slug}$`));
  await expect((await sceneInView(page)).getByTestId("architecture-scene")).toHaveAttribute(
    "data-drawn",
  );
  const nextLine = await lineColour(page);

  expect(nextLine).not.toBe(firstLine);
  await expect.poll(() => scenePixelsOf(page, nextLine)).toBeGreaterThan(50);
  expect(await scenePixelsOf(page, firstLine)).toBe(0);
});

test("the wheel over the architecture scene scrolls the page", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`/work/${caseStudies[0].slug}`);
  const scene = (await sceneInView(page)).getByTestId("architecture-scene");
  await expect(scene).toHaveAttribute("data-drawn");

  await wheelOver(page, scene);
});

test("keyboard focus passes over the architecture scene", async ({ page }) => {
  await page.goto(`/work/${caseStudies[0].slug}`);
  const scene = (await sceneInView(page)).getByTestId("architecture-scene");

  await page
    .getByRole("navigation", { name: site.labels.stationBar })
    .getByRole("link")
    .last()
    .focus();
  const backToDepartures = page.getByRole("link", { name: site.labels.backToDepartures });
  for (let presses = 0; presses < 60; presses += 1) {
    await page.keyboard.press("Tab");
    expect(await scene.evaluate((element) => element.contains(document.activeElement))).toBe(false);
    if (await backToDepartures.evaluate((link) => link === document.activeElement)) break;
  }
  await expect(backToDepartures).toBeFocused();
});

test.describe("with JavaScript off", () => {
  test.use({ javaScriptEnabled: false });

  test("a platform shows its architecture drawing and every section heading, none waiting to flap in", async ({
    page,
  }) => {
    const [study] = caseStudies;
    await page.goto(`/work/${study.slug}`);

    await expect(
      architectureSection(page).getByRole("img", {
        name: `${site.labels.architectureDrawing}: ${study.title}`,
      }),
    ).toBeVisible();
    for (const label of [site.labels.whatItDoes, site.labels.architecture, site.labels.decisions]) {
      await expect(page.getByRole("heading", { level: 2, name: label })).toHaveCSS("opacity", "1");
    }
  });
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the architecture scene still shows", async ({ page }) => {
    await page.goto(`/work/${caseStudies[0].slug}`);

    await sceneInView(page);
  });
});

test("at 1440 the architecture stays in view beside the decisions, and only Decisions is current", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const [study] = caseStudies;
  await page.goto(`/work/${study.slug}`);
  const decisions = page.getByRole("region", { name: site.labels.decisions, exact: true });

  await decisions
    .getByRole("article")
    .nth(2)
    .evaluate((card) => card.scrollIntoView({ block: "center", behavior: "instant" }));

  await expect(page.getByTestId("architecture-scene")).toBeInViewport({ ratio: 1 });
  const menu = page.getByRole("navigation", { name: site.labels.sectionMenu });
  await expect(menu.locator("[aria-current]")).toHaveCount(1);
  await expect(menu.getByRole("link", { name: site.labels.decisions })).toHaveAttribute(
    "aria-current",
    "location",
  );
});

// A phone, and the sticky column beside the decisions at three desktop widths.
for (const viewport of [
  { width: 390, height: 844 },
  { width: 1024, height: 900 },
  { width: 1280, height: 900 },
  { width: 1440, height: 900 },
]) {
  test.describe(`scene labels at ${viewport.width} by ${viewport.height}`, () => {
    test.use({ viewport });

    for (const study of caseStudies) {
      test(`${study.slug} scene labels keep a clear gap and stay inside the frame`, async ({
        page,
      }) => {
        await page.goto(`/work/${study.slug}`);
        const scene = (await sceneInView(page)).getByTestId("architecture-scene");
        await expect(scene.getByTestId("scene-labels").locator("span")).toHaveCount(
          study.architecture.nodes.length,
        );

        await expect(async () => {
          const { frame, plates } = await scene.evaluate(plateLayout);
          for (const plate of plates) {
            expect(isInside(plate, frame), plate.label).toBe(true);
          }
          for (const [index, a] of plates.entries()) {
            for (const b of plates.slice(index + 1)) {
              expect(gapBetween(a, b), `${a.label} and ${b.label}`).toBeGreaterThanOrEqual(8);
            }
          }
        }).toPass({ timeout: 5_000 });
      });
    }
  });
}

test.describe("at 390 by 844", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const study of caseStudies) {
    test(`${study.slug} recreated interface fits the width without sideways scroll`, async ({
      page,
    }) => {
      await page.goto(`/work/${study.slug}`);
      const figure = page
        .getByRole("region", { name: site.labels.whatItDoes, exact: true })
        .getByRole("figure")
        .filter({ hasText: site.labels.recreatedNote });
      await figure.scrollIntoViewIfNeeded();
      await expect(figure).toBeVisible();

      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
    });
  }

  test("the page never scrolls sideways around the architecture scene", async ({ page }) => {
    await page.goto(`/work/${caseStudies[0].slug}`);
    await sceneInView(page);

    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      390,
    );
  });
});

test.describe("without WebGL", { tag: "@no-webgl" }, () => {
  test("hovering a decision lights its nodes in the drawing and dims the rest", async ({
    page,
  }) => {
    const [study] = caseStudies;
    const [decision] = study.decisions;
    await page.goto(`/work/${study.slug}`);
    const drawing = page.getByRole("img", {
      name: `${site.labels.architectureDrawing}: ${study.title}`,
    });

    await page
      .getByRole("region", { name: site.labels.decisions, exact: true })
      .getByRole("article")
      .first()
      .hover();

    const lit = drawing.locator("[data-node][data-highlighted]");
    await expect(lit).toHaveCount(decision.nodes.length);
    for (const id of decision.nodes) {
      await expect(drawing.locator(`[data-node="${id}"]`)).toHaveAttribute("data-highlighted");
    }
    const unlit = study.architecture.nodes.find((node) => !decision.nodes.includes(node.id));
    await expect(drawing.locator(`[data-node="${unlit?.id}"]`)).toHaveCSS("opacity", "0.3");
  });

  test("the platform shows the architecture drawing in place of the scene", async ({ page }) => {
    const [study] = caseStudies;
    await page.goto(`/work/${study.slug}`);
    expect(
      await page.evaluate(() => document.createElement("canvas").getContext("webgl2")),
    ).toBeNull();

    const section = architectureSection(page);
    await section.scrollIntoViewIfNeeded();
    await expect(
      section.getByRole("img", { name: `${site.labels.architectureDrawing}: ${study.title}` }),
    ).toBeVisible();
    await expect(section.locator("canvas")).toHaveCount(0);
  });

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 1024, height: 768 },
    { width: 390, height: 844 },
  ]) {
    test(`at ${viewport.width} the drawing fits its frame's height and the wheel over it scrolls the page`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      const [study] = caseStudies;
      await page.goto(`/work/${study.slug}`);
      const frame = page.getByRole("region", {
        name: `${site.labels.architecture}: ${study.title}`,
      });

      expect(await frame.evaluate((element) => element.scrollHeight <= element.clientHeight)).toBe(
        true,
      );
      await wheelOver(page, frame);
    });
  }

  test("at 1440 the drawing fits its frame, which takes no keyboard focus", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const [study] = caseStudies;
    await page.goto(`/work/${study.slug}`);
    const frame = page.getByRole("region", {
      name: `${site.labels.architecture}: ${study.title}`,
    });

    expect(await frame.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(
      true,
    );
    await expect(frame).not.toHaveAttribute("tabindex");
  });

  test.describe("at 390 by 844", () => {
    test.use({ viewport: { width: 390, height: 844 } });

    for (const study of caseStudies) {
      test(`${study.slug} drawing labels render at 12px or more`, async ({ page }) => {
        await page.goto(`/work/${study.slug}`);
        const drawing = page.getByRole("img", {
          name: `${site.labels.architectureDrawing}: ${study.title}`,
        });

        const sizes = await drawing.evaluate((svg) => {
          if (!(svg instanceof SVGSVGElement)) throw new Error("Expected the drawing's svg");
          const { width, height } = svg.viewBox.baseVal;
          const box = svg.getBoundingClientRect();
          const scale = Math.min(box.width / width, box.height / height);
          return [...svg.querySelectorAll("text")].map(
            (label) => Number.parseFloat(getComputedStyle(label).fontSize) * scale,
          );
        });
        expect(sizes).toHaveLength(study.architecture.nodes.length);
        expect(Math.min(...sizes)).toBeGreaterThanOrEqual(12);
      });
    }

    test("the page never scrolls sideways; the drawing pans sideways inside its frame by keyboard", async ({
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
