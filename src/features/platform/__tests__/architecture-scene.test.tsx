import { act, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { caseStudies } from "@/content/case-studies";
import { site } from "@/content/site";
import { renderInRouter } from "@/testing/render-in-router";
import { PlatformPage } from "../platform-page";

const [study] = caseStudies;
const drawingName = `${site.labels.architectureDrawing}: ${study.title}`;
const sceneName = `${site.labels.architectureScene}: ${study.title}`;

type Sighting = { target: Element; isIntersecting: boolean };
let observers: { callback: (entries: Sighting[]) => void; targets: Element[] }[] = [];

function scrollEverythingIntoView() {
  act(() => {
    for (const { callback, targets } of observers) {
      callback(targets.map((target) => ({ target, isIntersecting: true })));
    }
  });
}

beforeEach(() => {
  observers = [];
  vi.stubGlobal("matchMedia", (query: string) => ({
    media: query,
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      targets: Element[] = [];
      constructor(callback: (entries: Sighting[]) => void) {
        observers.push({ callback, targets: this.targets });
      }
      observe(target: Element) {
        this.targets.push(target);
      }
      unobserve() {}
      disconnect() {}
    },
  );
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

const stubWebGL = () =>
  vi
    .spyOn(HTMLCanvasElement.prototype, "getContext")
    .mockImplementation((contextId: string) =>
      contextId === "webgl2" ? Object.create(null) : null,
    );

test("until the section nears the view, the platform shows the drawing and asks for no WebGL", async () => {
  const getContext = stubWebGL();

  await renderInRouter(<PlatformPage study={study} />);

  expect(screen.getByRole("img", { name: drawingName })).toBeInTheDocument();
  expect(getContext).not.toHaveBeenCalled();
});

test("without WebGL the platform keeps the architecture drawing and no canvas", async () => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);

  const { container } = await renderInRouter(<PlatformPage study={study} />);
  scrollEverythingIntoView();

  expect(screen.getByRole("img", { name: drawingName })).toBeInTheDocument();
  expect(container.querySelector("canvas")).toBeNull();
  expect(screen.queryByRole("img", { name: sceneName })).toBeNull();
});

test("with WebGL the scene replaces the drawing once the section nears the view", async () => {
  stubWebGL();

  await renderInRouter(<PlatformPage study={study} />);
  scrollEverythingIntoView();

  const scene = await screen.findByTestId("architecture-scene", {}, { timeout: 15_000 });
  expect(scene).toHaveAccessibleName(sceneName);
  expect(screen.queryByRole("img", { name: drawingName })).toBeNull();
}, 20_000);
