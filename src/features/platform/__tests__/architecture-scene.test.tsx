import { screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { caseStudies } from "@/content/case-studies";
import { site } from "@/content/site";
import { renderInRouter } from "@/testing/render-in-router";
import { PlatformPage } from "../platform-page";

const [study] = caseStudies;
const drawingName = `${site.labels.architectureDrawing}: ${study.title}`;

beforeEach(() => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    media: query,
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  // jsdom has no ResizeObserver; a canvas that is never measured never starts a WebGL renderer.
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test("without WebGL the platform shows the architecture drawing and no canvas", async () => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);

  const { container } = await renderInRouter(<PlatformPage study={study} />);

  expect(screen.getByRole("img", { name: drawingName })).toBeInTheDocument();
  expect(container.querySelector("canvas")).toBeNull();
  expect(screen.queryByTestId("architecture-scene")).toBeNull();
});

test("with WebGL the platform loads the architecture scene in place of the drawing", async () => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation((contextId: string) =>
    contextId === "webgl2" ? Object.create(null) : null,
  );

  await renderInRouter(<PlatformPage study={study} />);

  expect(
    await screen.findByTestId("architecture-scene", {}, { timeout: 15000 }),
  ).toBeInTheDocument();
  expect(screen.queryByRole("img", { name: drawingName })).toBeNull();
});
