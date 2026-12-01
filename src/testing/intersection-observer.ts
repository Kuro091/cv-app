import { act } from "@testing-library/react";
import { vi } from "vite-plus/test";

type Sighting = { target: Element; isIntersecting: boolean };
let observers: { callback: (entries: Sighting[]) => void; targets: Element[] }[] = [];

export function stubIntersectionObserver() {
  observers = [];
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
}

function sightEverything(isIntersecting: boolean) {
  act(() => {
    for (const { callback, targets } of observers) {
      callback(targets.map((target) => ({ target, isIntersecting })));
    }
  });
}

export const scrollEverythingIntoView = () => sightEverything(true);
export const scrollEverythingOutOfView = () => sightEverything(false);
