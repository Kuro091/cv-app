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

// jsdom has no modal dialogs; these open and close them as browsers do, Escape and focus hand-back included.
const openedFrom = new WeakMap<HTMLDialogElement, Element | null>();

HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
  openedFrom.set(this, document.activeElement);
  this.open = true;
};

HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
  if (!this.open) return;
  this.open = false;
  this.dispatchEvent(new Event("close"));
  const opener = openedFrom.get(this);
  if (opener instanceof HTMLElement) opener.focus();
};

document.addEventListener("keydown", (event) => {
  const dialog = document.querySelector("dialog[open]");
  if (event.key !== "Escape" || !(dialog instanceof HTMLDialogElement)) return;
  if (dialog.dispatchEvent(new Event("cancel", { cancelable: true }))) dialog.close();
});

afterEach(cleanup);
