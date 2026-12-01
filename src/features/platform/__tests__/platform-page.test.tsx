import { screen, within } from "@testing-library/react";
import { beforeAll, expect, test, vi } from "vite-plus/test";
import { caseStudies } from "@/content/case-studies";
import { site } from "@/content/site";
import { stubMotionPreference } from "@/testing/motion-preference";
import { renderInRouter } from "@/testing/render-in-router";
import { PlatformPage } from "../platform-page";

beforeAll(() => {
  stubMotionPreference();
  // Without WebGL the page keeps the architecture drawing these tests read.
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

test.each(caseStudies)("the $slug platform shows its story and drawing", async (study) => {
  await renderInRouter(<PlatformPage study={study} />);

  expect(screen.getByRole("heading", { level: 1, name: study.title })).toBeInTheDocument();
  expect(screen.getByText(study.summary)).toBeInTheDocument();
  for (const decision of study.decisions) {
    expect(screen.getByRole("heading", { level: 3, name: decision.title })).toBeInTheDocument();
  }
  const drawing = within(
    screen.getByRole("img", { name: `${site.labels.architectureDrawing}: ${study.title}` }),
  );
  for (const node of study.architecture.nodes) {
    // A wrapped label spreads over line spans, so match the whole SVG text element.
    const label = drawing.getByText(
      (_, element) => element?.tagName === "text" && element.textContent === node.label,
    );
    expect(label).toBeInTheDocument();
  }
});

test.each(caseStudies)(
  "the $slug platform shows its recreated interface under what it does",
  async (study) => {
    await renderInRouter(<PlatformPage study={study} />);

    const whatItDoes = within(screen.getByRole("region", { name: site.labels.whatItDoes }));
    expect(whatItDoes.getByRole("figure")).toContainElement(
      whatItDoes.getByText(site.labels.recreatedNote),
    );
  },
);

test("leads home and back to the departures board", async () => {
  await renderInRouter(<PlatformPage study={caseStudies[0]} />);

  expect(screen.getByRole("link", { name: site.labels.home })).toHaveAttribute("href", "/");
  expect(screen.getByRole("link", { name: site.labels.backToDepartures })).toHaveAttribute(
    "href",
    "/#departures",
  );
});

test("the platform sign carries the study's platform number", async () => {
  const [, second] = caseStudies;
  await renderInRouter(<PlatformPage study={second} />);

  expect(screen.getByText("2")).toHaveTextContent(`${site.labels.platform} 2`);
});

test("the drawing scrolls inside a frame that takes focus and names the study", async () => {
  const [study] = caseStudies;
  await renderInRouter(<PlatformPage study={study} />);

  const frame = screen.getByRole("region", { name: `${site.labels.architecture}: ${study.title}` });
  expect(frame).toHaveAttribute("tabindex", "0");
});

test.each(caseStudies)("only the $slug line runs behind the platform header", async (study) => {
  await renderInRouter(<PlatformPage study={study} />);

  const map = screen.getByTestId("line-map");
  const lines = Array.from(map.querySelectorAll("[data-line]"), (line) =>
    line.getAttribute("data-line"),
  );
  expect(lines).toEqual([study.line]);
});
