import { createRef } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vite-plus/test";
import { site } from "@/content/site";
import { Corgi, type CorgiHandle } from "../corgi";

let reducedMotion = false;
const preferenceListeners = new Set<() => void>();

// Motion reads the preference once per module and then follows change events.
function preferReducedMotion(reduce: boolean) {
  reducedMotion = reduce;
  preferenceListeners.forEach((listener) => listener());
}

beforeAll(() => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    media: query,
    get matches() {
      return reducedMotion && query.includes("prefers-reduced-motion");
    },
    addEventListener: (_type: string, listener: () => void) => preferenceListeners.add(listener),
    removeEventListener: (_type: string, listener: () => void) =>
      preferenceListeners.delete(listener),
  }));
});

beforeEach(() => preferReducedMotion(false));

afterEach(() => {
  vi.useRealTimers();
});

function corgiButton() {
  return screen.getByRole("button", { name: site.labels.corgiName });
}

function pose() {
  return corgiButton().querySelector("svg")?.getAttribute("data-pose");
}

test("is a button reachable by Tab that offers a trick", async () => {
  const user = userEvent.setup();
  render(<Corgi size="large" />);

  await user.tab();

  expect(corgiButton()).toHaveFocus();
  expect(corgiButton()).toHaveAccessibleDescription(site.labels.corgiTricks);
});

test("Enter does a trick and barks in a bubble that is announced", async () => {
  const user = userEvent.setup();
  const onTrick = vi.fn<() => void>();
  render(<Corgi size="large" onTrick={onTrick} />);
  expect(screen.queryByText(site.labels.corgiBark)).not.toBeInTheDocument();

  await user.tab();
  await user.keyboard("{Enter}");

  expect(corgiButton()).toHaveAttribute("data-state", "trick");
  expect(screen.getByText(site.labels.corgiBark).closest("[aria-live='polite']")).not.toBeNull();
  expect(onTrick).toHaveBeenCalledOnce();
});

test("tricks cycle through sit, spin and bark, then it settles back to idle", async () => {
  vi.useFakeTimers();
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  render(<Corgi size="large" />);
  await user.tab();

  const poses = [];
  for (let trick = 0; trick < 3; trick += 1) {
    await user.keyboard(" ");
    poses.push(pose());
  }
  await act(() => vi.advanceTimersByTimeAsync(5000));

  expect(poses).toEqual(["sit", "spin", "bark"]);
  expect(corgiButton()).toHaveAttribute("data-state", "idle");
  expect(screen.queryByText(site.labels.corgiBark)).not.toBeInTheDocument();
});

test("naps after 20 seconds without input", () => {
  vi.useFakeTimers();
  render(<Corgi size="large" />);

  act(() => {
    vi.advanceTimersByTime(19_000);
  });
  expect(corgiButton()).not.toHaveAttribute("data-state", "napping");
  act(() => {
    vi.advanceTimersByTime(1000);
  });

  expect(corgiButton()).toHaveAttribute("data-state", "napping");
  expect(pose()).toBe("nap");
});

test("any input restarts the nap countdown", () => {
  vi.useFakeTimers();
  render(<Corgi size="large" />);

  act(() => {
    vi.advanceTimersByTime(15_000);
  });
  fireEvent.keyDown(window, { key: "ArrowDown" });
  act(() => {
    vi.advanceTimersByTime(15_000);
  });

  expect(corgiButton()).not.toHaveAttribute("data-state", "napping");
});

test("a mouse resting on it pets it, and leaving lets it be", () => {
  render(<Corgi size="large" />);

  fireEvent.pointerEnter(corgiButton(), { pointerType: "mouse" });
  expect(corgiButton()).toHaveAttribute("data-state", "petted");
  expect(pose()).toBe("petted");

  fireEvent.pointerLeave(corgiButton(), { pointerType: "mouse" });
  expect(corgiButton()).toHaveAttribute("data-state", "idle");
});

test("sets off when sent to a section", () => {
  const corgi = createRef<CorgiHandle>();
  render(<Corgi size="large" ref={corgi} />);

  act(() => corgi.current?.travel("contact"));

  expect(corgiButton()).toHaveAttribute("data-state", "travelling");
});

test("with reduced motion it holds a fixed pose and still answers Enter with a new one", async () => {
  preferReducedMotion(true);
  const user = userEvent.setup();
  const corgi = createRef<CorgiHandle>();
  render(<Corgi size="large" ref={corgi} />);
  const movedParts = () =>
    Array.from(corgiButton().querySelectorAll<SVGElement>("svg *"))
      .map((part) => part.style.transform)
      .filter((transform) => transform && transform !== "none");

  fireEvent.pointerMove(window, { clientX: 0, clientY: 0 });
  await new Promise((resolve) => setTimeout(resolve, 100));
  expect(pose()).toBe("stand");
  expect(movedParts()).toEqual([]);

  act(() => corgi.current?.travel("contact"));
  expect(corgiButton()).not.toHaveAttribute("data-state", "travelling");

  await user.tab();
  await user.keyboard("{Enter}");

  expect(pose()).toBe("sit");
  expect(screen.getByText(site.labels.corgiBark)).toBeInTheDocument();
});
