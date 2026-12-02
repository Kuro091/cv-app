import { expect, test } from "vite-plus/test";
import { alongTrack, corgiAlong, trackCurve } from "../scene-parts";

// An L-shaped track: ten units east, a rounded corner, then six units south.
const curve = trackCurve([
  [0, 0, 0],
  [10, 0, 0],
  [10, 0, 6],
]);
const length = curve.getLength();
const halfBuilding = 1.5;

test("a train leaves the first building's wall and stops at the last one's", () => {
  const departure = curve.getPointAt(alongTrack(curve, 0, 0));
  const arrival = curve.getPointAt(alongTrack(curve, 1, 0));

  expect(departure.x).toBeCloseTo(halfBuilding);
  expect(departure.z).toBeCloseTo(0);
  expect(arrival.x).toBeCloseTo(10);
  expect(arrival.z).toBeCloseTo(6 - halfBuilding);
});

test("halfway, the train is halfway between the two walls along the track", () => {
  const along = alongTrack(curve, 0.5, 0) * length;

  expect(along).toBeCloseTo(length / 2);
});

test("cars follow the lead car at an even spacing", () => {
  const [lead, second, third] = [0, 1, 2].map((carsBehind) => alongTrack(curve, 0.5, carsBehind));
  const gap = (lead - second) * length;

  expect(gap).toBeGreaterThan(0);
  expect((second - third) * length).toBeCloseTo(gap);
});

test("cars still inside the first building wait at the track's start", () => {
  expect(alongTrack(curve, 0, 5)).toBe(0);
});

test("the corgi trots ahead of the lead car and waits at the far wall", () => {
  expect(corgiAlong(curve, 0.5)).toBeGreaterThan(alongTrack(curve, 0.5, 0));
  expect(corgiAlong(curve, 1)).toBe(alongTrack(curve, 1, 0));
});
