import { screen, within } from "@testing-library/react";
import { beforeAll, expect, test, vi } from "vite-plus/test";
import { caseStudies } from "@/content/case-studies";
import { site } from "@/content/site";
import { platformSections } from "@/features/navigation/sections";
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

test("leads back to the departures board", async () => {
  await renderInRouter(<PlatformPage study={caseStudies[0]} />);

  expect(screen.getByRole("link", { name: site.labels.backToDepartures })).toHaveAttribute(
    "href",
    "/#departures",
  );
});

test("the platform sign carries the study's platform number", async () => {
  const [, second] = caseStudies;
  await renderInRouter(<PlatformPage study={second} />);

  const plate = (_: string, element: Element | null) =>
    element?.textContent === `${site.labels.platform} 2`;
  expect(screen.getByText(plate)).toBeInTheDocument();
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

test("the section menu lists the platform's sections", async () => {
  await renderInRouter(<PlatformPage study={caseStudies[0]} />);
  const menu = within(screen.getByRole("navigation", { name: site.labels.sectionMenu }));

  for (const section of platformSections) {
    const sign = menu.getByRole("link", { name: site.labels[section.label] });
    expect(sign).toHaveAttribute("href", `#${section.id}`);
    expect(document.getElementById(section.id)).toHaveAccessibleName(site.labels[section.label]);
  }
});

test.each([
  { at: 0, previous: caseStudies.length - 1, next: 1 },
  { at: caseStudies.length - 1, previous: caseStudies.length - 2, next: 0 },
])("platform $at leads to the previous and next departures, wrapping round", async (case_) => {
  await renderInRouter(<PlatformPage study={caseStudies[case_.at]} />);

  const previous = screen.getByRole("link", { name: new RegExp(site.labels.previousDeparture) });
  const next = screen.getByRole("link", { name: new RegExp(site.labels.nextDeparture) });
  expect(previous).toHaveAttribute("href", `/work/${caseStudies[case_.previous].slug}`);
  expect(previous).toHaveTextContent(caseStudies[case_.previous].title);
  expect(next).toHaveAttribute("href", `/work/${caseStudies[case_.next].slug}`);
  expect(next).toHaveTextContent(caseStudies[case_.next].title);
});

const kindLabels = {
  request: site.labels.edgeRequest,
  message: site.labels.edgeMessage,
  stream: site.labels.edgeStream,
};

test.each(caseStudies)(
  "the $slug drawing's legend lists only the tracks it uses",
  async (study) => {
    await renderInRouter(<PlatformPage study={study} />);

    const figure = screen
      .getByRole("img", { name: `${site.labels.architectureDrawing}: ${study.title}` })
      .closest("figure");
    if (!figure) throw new Error("Expected the drawing inside a figure");
    const [legend] = within(figure).getAllByRole("list");
    const used = new Set(study.architecture.edges.map((edge) => kindLabels[edge.kind]));
    const listed = within(legend)
      .getAllByRole("listitem")
      .map((item) => item.textContent);
    expect(new Set(listed)).toEqual(used);
    expect(listed).toHaveLength(used.size);
  },
);
