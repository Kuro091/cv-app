import type { ReactNode } from "react";
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRouter,
} from "@tanstack/react-router";
import { render, screen, within } from "@testing-library/react";
import { beforeAll, expect, test, vi } from "vite-plus/test";
import { caseStudies } from "@/content/case-studies";
import { site } from "@/content/site";
import { PlatformPage } from "../platform-page";

beforeAll(() => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    media: query,
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});

function renderInRouter(page: ReactNode) {
  const router = createRouter({
    routeTree: createRootRoute({ component: () => page }),
    history: createMemoryHistory(),
  });
  return render(<RouterProvider router={router} />);
}

test.each(caseStudies)("the $slug platform shows its story and drawing", async (study) => {
  renderInRouter(<PlatformPage study={study} />);

  expect(await screen.findByRole("heading", { level: 1, name: study.title })).toBeInTheDocument();
  expect(screen.getByText(study.summary)).toBeInTheDocument();
  for (const decision of study.decisions) {
    expect(screen.getByRole("heading", { level: 3, name: decision.title })).toBeInTheDocument();
  }
  const drawing = within(screen.getByRole("img", { name: site.labels.architectureDrawing }));
  for (const node of study.architecture.nodes) {
    // A wrapped label spreads over line spans, so match the whole SVG text element.
    const label = drawing.getByText(
      (_, element) => element?.tagName === "text" && element.textContent === node.label,
    );
    expect(label).toBeInTheDocument();
  }
});

test("leads home and back to the departures board", async () => {
  renderInRouter(<PlatformPage study={caseStudies[0]} />);

  expect(await screen.findByRole("link", { name: site.labels.home })).toHaveAttribute("href", "/");
  expect(screen.getByRole("link", { name: site.labels.backToDepartures })).toHaveAttribute(
    "href",
    "/#departures",
  );
});
