import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vite-plus/test";

// jsdom does not implement scrolling; the router restores scroll on every navigation.
window.scrollTo = () => {};

// jsdom lays nothing out, so a range of text measures as an empty box, as elements already do.
Range.prototype.getBoundingClientRect = () => document.body.getBoundingClientRect();

// jsdom has no IntersectionObserver; in tests nothing scrolls into view unless a test says so.
window.IntersectionObserver = class {
  readonly root = null;
  readonly rootMargin = "";
  readonly scrollMargin = "";
  readonly thresholds = [];
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
};

afterEach(cleanup);
