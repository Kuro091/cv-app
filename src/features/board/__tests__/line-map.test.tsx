import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import {
  scrollEverythingIntoView,
  scrollEverythingOutOfView,
  stubIntersectionObserver,
} from "@/testing/intersection-observer";
import { preferReducedMotion, stubMotionPreference } from "@/testing/motion-preference";
import { LineMap, type Route } from "../line-map";

const routes: Route[] = [
  {
    line: "teal",
    points: [
      [0, 40],
      [600, 40],
    ],
    stations: [[300, 40]],
  },
  {
    line: "red",
    points: [
      [0, 80],
      [300, 80],
      [340, 120],
      [600, 120],
    ],
    stations: [],
  },
];

let visibility: DocumentVisibilityState = "visible";

beforeEach(() => {
  stubMotionPreference();
  preferReducedMotion(false);
  stubIntersectionObserver();
  visibility = "visible";
  vi.spyOn(document, "visibilityState", "get").mockImplementation(() => visibility);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function renderMap() {
  render(<LineMap routes={routes} width={600} height={160} />);
}

function switchTab(state: DocumentVisibilityState) {
  visibility = state;
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

const trainPositions = () =>
  Array.from(screen.getByTestId("line-map").querySelectorAll("[data-train]"), (train) =>
    train.getAttribute("stroke-dashoffset"),
  );

// The last frame before a stop still reaches the page, so read positions a frame later.
async function positionsAfterAFrame() {
  await new Promise(requestAnimationFrame);
  return trainPositions();
}

async function positionsAfterAWhile() {
  await new Promise((resolve) => setTimeout(resolve, 250));
  return trainPositions();
}

test("runs a train on every line", () => {
  renderMap();

  expect(trainPositions()).toHaveLength(routes.length);
});

test("trains move along their lines while the map is in view", async () => {
  renderMap();
  scrollEverythingIntoView();

  const before = trainPositions();
  await waitFor(() => expect(trainPositions()).not.toEqual(before));
});

test("the map stays still under reduced motion", async () => {
  preferReducedMotion(true);
  renderMap();
  scrollEverythingIntoView();

  const resting = trainPositions();
  expect(await positionsAfterAWhile()).toEqual(resting);
});

test("trains wait until the map comes into view and stop once it leaves", async () => {
  renderMap();
  const resting = trainPositions();
  expect(await positionsAfterAWhile()).toEqual(resting);

  scrollEverythingIntoView();
  await waitFor(() => expect(trainPositions()).not.toEqual(resting));
  scrollEverythingOutOfView();
  const stopped = await positionsAfterAFrame();
  expect(await positionsAfterAWhile()).toEqual(stopped);
});

test("trains stop while the tab is hidden and run again when it returns", async () => {
  renderMap();
  scrollEverythingIntoView();
  switchTab("hidden");
  const hidden = await positionsAfterAFrame();
  expect(await positionsAfterAWhile()).toEqual(hidden);

  switchTab("visible");
  const before = trainPositions();
  await waitFor(() => expect(trainPositions()).not.toEqual(before));
});
