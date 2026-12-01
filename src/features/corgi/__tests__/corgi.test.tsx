import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vite-plus/test";
import { site } from "@/content/site";
import { CorgiDock, CorgiProvider, useCorgiCompanion } from "../corgi";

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

function Page() {
  const corgi = useCorgiCompanion();
  return (
    <CorgiProvider corgi={corgi}>
      <section aria-label="Start">
        <CorgiDock section="start" />
      </section>
      <section aria-label="Contact">
        <CorgiDock section="contact" />
      </section>
      <button type="button" onClick={() => corgi.travel("contact")}>
        Jump to contact
      </button>
    </CorgiProvider>
  );
}

function renderPage() {
  return render(<Page />);
}

function corgiButton() {
  return screen.getByRole("button", { name: site.labels.corgiName });
}

function pose() {
  return corgiButton().querySelector("svg")?.getAttribute("data-pose");
}

function announced() {
  return screen.getByRole("status").textContent;
}

test("is a button reachable by Tab that offers a trick", async () => {
  const user = userEvent.setup();
  renderPage();

  await user.tab();

  expect(corgiButton()).toHaveFocus();
  expect(corgiButton()).toHaveAccessibleDescription(site.labels.corgiTricks);
});

test("Enter barks in a bubble and announces it", async () => {
  const user = userEvent.setup();
  renderPage();
  expect(screen.queryByText(site.labels.corgiBark)).not.toBeInTheDocument();

  await user.tab();
  await user.keyboard("{Enter}");

  expect(corgiButton()).toHaveAttribute("data-state", "trick");
  expect(pose()).toBe("bark");
  expect(announced()).toBe(site.labels.corgiBark);
  expect(screen.getAllByText(site.labels.corgiBark)).toHaveLength(2);
});

test("tricks cycle bark, sit and spin, each announced, then it settles back to idle", async () => {
  vi.useFakeTimers();
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  renderPage();
  await user.tab();

  const seen = [];
  for (let trick = 0; trick < 3; trick += 1) {
    await user.keyboard(" ");
    seen.push([pose(), announced()]);
  }
  await act(() => vi.advanceTimersByTimeAsync(5000));

  expect(seen).toEqual([
    ["bark", site.labels.corgiBark],
    ["sit", site.labels.corgiSit],
    ["spin", site.labels.corgiSpin],
  ]);
  expect(corgiButton()).toHaveAttribute("data-state", "idle");
  expect(announced()).toBe("");
});

test("a press during a trick announces again with a fresh live node", async () => {
  const user = userEvent.setup();
  renderPage();
  await user.tab();

  await user.keyboard("{Enter}");
  const first = screen.getByRole("status").firstElementChild;
  await user.keyboard("{Enter}");

  expect(screen.getByRole("status").firstElementChild).not.toBe(first);
});

test("naps after 20 seconds without input", () => {
  vi.useFakeTimers();
  renderPage();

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
  renderPage();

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
  renderPage();

  fireEvent.pointerEnter(corgiButton(), { pointerType: "mouse" });
  expect(corgiButton()).toHaveAttribute("data-state", "petted");
  expect(pose()).toBe("petted");

  fireEvent.pointerLeave(corgiButton(), { pointerType: "mouse" });
  expect(corgiButton()).toHaveAttribute("data-state", "idle");
});

test("while it trots to a section there is no button to focus", async () => {
  const user = userEvent.setup();
  renderPage();

  await user.click(screen.getByRole("button", { name: "Jump to contact" }));

  expect(screen.queryByRole("button", { name: site.labels.corgiName })).not.toBeInTheDocument();
  expect(document.querySelector("svg[data-pose='trot']")).not.toBeNull();
});

test("with reduced motion it holds a fixed pose, answers Enter with a new one and moves without trotting", async () => {
  preferReducedMotion(true);
  const user = userEvent.setup();
  renderPage();
  const movedParts = () =>
    Array.from(corgiButton().querySelectorAll<SVGElement>("svg *"))
      .map((part) => part.style.transform)
      .filter((transform) => transform && transform !== "none");

  fireEvent.pointerMove(window, { clientX: 0, clientY: 0 });
  await new Promise((resolve) => setTimeout(resolve, 100));
  expect(pose()).toBe("stand");
  expect(movedParts()).toEqual([]);

  await user.tab();
  await user.keyboard("{Enter}");
  expect(pose()).toBe("bark");

  await user.click(screen.getByRole("button", { name: "Jump to contact" }));

  expect(document.querySelector("svg[data-pose='trot']")).toBeNull();
  expect(
    within(screen.getByRole("region", { name: "Contact" })).getByRole("button", {
      name: site.labels.corgiName,
    }),
  ).toBeInTheDocument();
});
