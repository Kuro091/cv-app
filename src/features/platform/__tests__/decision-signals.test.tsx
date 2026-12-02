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

function signal(index: number) {
  const decisions = within(screen.getByRole("region", { name: site.labels.decisions }));
  return decisions.getAllByRole("article")[index];
}

function highlightedNodes() {
  const drawing = screen.getByRole("img", {
    name: `${site.labels.architectureDrawing}: ${study.title}`,
  });
  return Array.from(drawing.querySelectorAll("[data-highlighted]"), (node) =>
    node.getAttribute("data-node"),
  );
}

test("each decision is a numbered signal naming the nodes it calls at", async () => {
  await renderInRouter(<PlatformPage study={study} />);

  for (const [index, decision] of study.decisions.entries()) {
    const card = within(signal(index));
    expect(card.getByRole("heading", { level: 3, name: decision.title })).toBeInTheDocument();
    expect(signal(index)).toHaveTextContent(`${site.labels.signal} ${index + 1}`);
    for (const id of decision.nodes) {
      const node = study.architecture.nodes.find((candidate) => candidate.id === id);
      if (!node) throw new Error(`The architecture has no node ${id}`);
      expect(signal(index)).toHaveTextContent(node.label);
    }
  }
});

test("hovering a signal lights exactly its nodes in the drawing, and leaving clears them", async () => {
  await renderInRouter(<PlatformPage study={study} />);
  const [, second] = study.decisions;

  expect(highlightedNodes()).toEqual([]);
  fireEvent.pointerEnter(signal(1), { pointerType: "mouse" });
  expect(new Set(highlightedNodes())).toEqual(new Set(second.nodes));

  fireEvent.pointerLeave(signal(1), { pointerType: "mouse" });
  expect(highlightedNodes()).toEqual([]);
});

test("keyboard focus on a signal lights its nodes, and moving on clears them", async () => {
  await renderInRouter(<PlatformPage study={study} />);
  const [first] = study.decisions;

  act(() => signal(0).focus());
  expect(new Set(highlightedNodes())).toEqual(new Set(first.nodes));

  act(() => signal(0).blur());
  expect(highlightedNodes()).toEqual([]);
});

test("leaving a hovered signal hands the light back to the keyboard-focused one", async () => {
  await renderInRouter(<PlatformPage study={study} />);
  const [first, second] = study.decisions;

  act(() => signal(0).focus());
  fireEvent.pointerEnter(signal(1), { pointerType: "mouse" });
  expect(new Set(highlightedNodes())).toEqual(new Set(second.nodes));

  fireEvent.pointerLeave(signal(1), { pointerType: "mouse" });
  expect(new Set(highlightedNodes())).toEqual(new Set(first.nodes));
});
