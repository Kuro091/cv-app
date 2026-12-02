import { act, fireEvent, screen, within } from "@testing-library/react";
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

const [study] = caseStudies;

function decisionItem(index: number) {
  const decisions = within(screen.getByRole("region", { name: site.labels.decisions }));
  return decisions.getAllByRole("article")[index];
}

function highlightedNodes() {
  const drawing = screen.getByRole("img", {
    name: `${site.labels.architectureDrawing}: ${study.title}`,
  });
  return Array.from(drawing.querySelectorAll("[data-node][data-highlighted]"), (node) =>
    node.getAttribute("data-node"),
  );
}

test("the decisions are an ordered list, each naming the nodes it calls at", async () => {
  await renderInRouter(<PlatformPage study={study} />);
  const decisions = within(screen.getByRole("region", { name: site.labels.decisions }));

  expect(decisions.getAllByRole("listitem")).toHaveLength(study.decisions.length);
  for (const [index, decision] of study.decisions.entries()) {
    const item = within(decisionItem(index));
    expect(item.getByRole("heading", { level: 3, name: decision.title })).toBeInTheDocument();
    for (const id of decision.nodes) {
      const node = study.architecture.nodes.find((candidate) => candidate.id === id);
      if (!node) throw new Error(`The architecture has no node ${id}`);
      expect(decisionItem(index)).toHaveTextContent(node.label);
    }
  }
});

function litNumbers() {
  const decisions = screen.getByRole("region", { name: site.labels.decisions });
  return Array.from(decisions.querySelectorAll("[data-lit]"), (number) => number.textContent);
}

function litTracks() {
  const drawing = screen.getByRole("img", {
    name: `${site.labels.architectureDrawing}: ${study.title}`,
  });
  return Array.from(drawing.querySelectorAll("path[data-highlighted]"), (track) =>
    track.getAttribute("data-track"),
  );
}

test("hovering a decision turns only its number to the line color and lights the tracks on its route", async () => {
  await renderInRouter(<PlatformPage study={study} />);
  const [first] = study.decisions;
  const route = study.architecture.edges
    .filter((edge) => first.nodes.includes(edge.from) && first.nodes.includes(edge.to))
    .map((edge) => `${edge.from}-${edge.to}`);

  fireEvent.pointerEnter(decisionItem(0), { pointerType: "mouse" });

  expect(litNumbers()).toEqual(["1"]);
  expect(route).not.toHaveLength(0);
  expect(litTracks()).toEqual(route);
});

test("a focused decision names the route it lights in a polite live region", async () => {
  await renderInRouter(<PlatformPage study={study} />);
  const [first] = study.decisions;
  const status = screen.getByText((_, element) => element?.getAttribute("aria-live") === "polite");
  expect(status).toBeEmptyDOMElement();

  act(() => decisionItem(0).focus());
  expect(status).toHaveTextContent(site.labels.routeLit);
  for (const id of first.nodes) {
    const node = study.architecture.nodes.find((candidate) => candidate.id === id);
    if (!node) throw new Error(`The architecture has no node ${id}`);
    expect(status).toHaveTextContent(node.label);
  }

  act(() => decisionItem(0).blur());
  expect(status).toBeEmptyDOMElement();
});

test("hovering a decision lights exactly its nodes in the drawing, and leaving clears them", async () => {
  await renderInRouter(<PlatformPage study={study} />);
  const [, second] = study.decisions;

  expect(highlightedNodes()).toEqual([]);
  fireEvent.pointerEnter(decisionItem(1), { pointerType: "mouse" });
  expect(new Set(highlightedNodes())).toEqual(new Set(second.nodes));

  fireEvent.pointerLeave(decisionItem(1), { pointerType: "mouse" });
  expect(highlightedNodes()).toEqual([]);
});

test("keyboard focus on a decision lights its nodes, and moving on clears them", async () => {
  await renderInRouter(<PlatformPage study={study} />);
  const [first] = study.decisions;

  act(() => decisionItem(0).focus());
  expect(new Set(highlightedNodes())).toEqual(new Set(first.nodes));

  act(() => decisionItem(0).blur());
  expect(highlightedNodes()).toEqual([]);
});

test("leaving a hovered decision hands the light back to the keyboard-focused one", async () => {
  await renderInRouter(<PlatformPage study={study} />);
  const [first, second] = study.decisions;

  act(() => decisionItem(0).focus());
  fireEvent.pointerEnter(decisionItem(1), { pointerType: "mouse" });
  expect(new Set(highlightedNodes())).toEqual(new Set(second.nodes));

  fireEvent.pointerLeave(decisionItem(1), { pointerType: "mouse" });
  expect(new Set(highlightedNodes())).toEqual(new Set(first.nodes));
});
