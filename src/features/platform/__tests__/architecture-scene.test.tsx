import { screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { caseStudies } from "@/content/case-studies";
import { site } from "@/content/site";
import {
  scrollEverythingIntoView,
  stubIntersectionObserver,
} from "@/testing/intersection-observer";
import { stubMotionPreference } from "@/testing/motion-preference";
import { renderInRouter } from "@/testing/render-in-router";
import { stubNoWebGL } from "@/testing/webgl";
import { PlatformPage } from "../platform-page";

const [study] = caseStudies;
const drawingName = `${site.labels.architectureDrawing}: ${study.title}`;
const sceneName = `${site.labels.architectureScene}: ${study.title}`;

beforeEach(() => {
  stubMotionPreference();
  stubIntersectionObserver();
  // jsdom has no font loading; the scene waits for fonts before it measures its plates.
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: { ready: Promise.resolve() },
  });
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

const loseContext = vi.fn<() => void>();
const stubWebGL = () =>
  vi
    .spyOn(HTMLCanvasElement.prototype, "getContext")
    .mockImplementation((contextId: string) =>
      contextId === "webgl2"
        ? Object.assign(Object.create(null), { getExtension: () => ({ loseContext }) })
        : null,
    );

test("until the section nears the view, the platform shows the drawing and asks for no WebGL", async () => {
  const getContext = stubWebGL();

  await renderInRouter(<PlatformPage study={study} />);

  expect(screen.getByRole("img", { name: drawingName })).toBeInTheDocument();
  expect(getContext).not.toHaveBeenCalled();
});

test("without WebGL the platform keeps the architecture drawing and no canvas", async () => {
  stubNoWebGL();

  const { container } = await renderInRouter(<PlatformPage study={study} />);
  scrollEverythingIntoView();

  expect(screen.getByRole("img", { name: drawingName })).toBeInTheDocument();
  expect(container.querySelector("canvas")).toBeNull();
  expect(screen.queryByRole("img", { name: sceneName })).toBeNull();
});

test("with WebGL the scene loads once the section nears the view, with the corgi on a track, and the drawing stays until the scene has drawn", async () => {
  const getContext = stubWebGL();

  await renderInRouter(<PlatformPage study={study} />);
  scrollEverythingIntoView();

  const scene = await screen.findByTestId("architecture-scene", {}, { timeout: 15_000 });
  expect(scene).toHaveAccessibleName(sceneName);
  expect(scene).toHaveAttribute("data-corgi", "on-track");
  expect(scene).not.toHaveAttribute("data-drawn");
  expect(screen.getByRole("img", { name: drawingName })).toBeVisible();
  // The probe asks for hardware drawing and lets its own context go.
  expect(getContext).toHaveBeenCalledWith("webgl2", { failIfMajorPerformanceCaveat: true });
  expect(loseContext).toHaveBeenCalled();
}, 20_000);
