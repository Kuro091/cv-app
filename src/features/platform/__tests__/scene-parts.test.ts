import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vite-plus/test";
import { alongTrack, corgiAlong, trackCurve, usePetting } from "../scene-parts";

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

afterEach(() => {
  vi.useRealTimers();
});

const pointer = (pointerType: string) => ({ pointerType, stopPropagation: () => {} });

test("a tap pets the corgi for a few wags, even when the finger jitters and lifts", () => {
  vi.useFakeTimers();
  const { result } = renderHook(() => usePetting());
  const finger = pointer("touch");

  act(() => {
    result.current.petHandlers.onPointerDown(finger);
    result.current.petHandlers.onPointerOver(finger);
    result.current.petHandlers.onPointerOut(finger);
  });
  expect(result.current.petting).toBe("tap");

  act(() => {
    vi.advanceTimersByTime(1200);
  });
  expect(result.current.petting).toBeNull();
});

test("a mouse pets the corgi while it hovers and stops when it leaves", () => {
  const { result } = renderHook(() => usePetting());
  const mouse = pointer("mouse");

  act(() => result.current.petHandlers.onPointerOver(mouse));
  expect(result.current.petting).toBe("hover");

  act(() => result.current.petHandlers.onPointerOut(mouse));
  expect(result.current.petting).toBeNull();
});
