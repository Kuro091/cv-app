import { render, screen, waitFor } from "@testing-library/react";
import { beforeAll, expect, test, vi } from "vite-plus/test";
import { FlapText } from "../flap-text";

const statement = "I build systems that stay easy to change.";
const tilesAtRest = "I BUILD SYSTEMSTHAT STAY EASY TOCHANGE.";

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

function renderStatement() {
  const { container } = render(
    <FlapText text={statement} columns={17} size="large" tone="ink" animate />,
  );
  return container.querySelector("[aria-hidden='true']");
}

test("exposes the full text to assistive technology", () => {
  preferReducedMotion(false);
  renderStatement();

  expect(screen.getByText(statement)).toBeInTheDocument();
});

test("shows every final letter at once and keeps it under reduced motion", async () => {
  preferReducedMotion(true);
  const tiles = renderStatement();

  expect(tiles?.textContent).toBe(tilesAtRest);
  await new Promise((resolve) => setTimeout(resolve, 300));
  expect(tiles?.textContent).toBe(tilesAtRest);
});

test("flips through other letters and settles on the text", async () => {
  preferReducedMotion(false);
  const tiles = renderStatement();

  await waitFor(() => expect(tiles?.textContent).not.toBe(tilesAtRest));
  await waitFor(() => expect(tiles?.textContent).toBe(tilesAtRest), { timeout: 1500 });
});
