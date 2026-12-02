import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, expect, test, vi } from "vite-plus/test";
import { preferReducedMotion, stubMotionPreference } from "@/testing/motion-preference";
import { FlapText } from "../flap-text";

const statement = ["I build systems", "that stay easy", "to change."];
const tilesAtRest = "IBUILDSYSTEMSTHATSTAYEASYTOCHANGE.";

beforeAll(stubMotionPreference);
afterEach(() => vi.useRealTimers());

function renderFlaps(lines: string[], columns: number) {
  const { container } = render(
    <FlapText lines={lines} columns={columns} size="large" tone="ink" flipOnMount />,
  );
  return container.querySelector("[aria-hidden='true']");
}

// Rows hold words, and each word is a group of tiles.
function rowsOfWords() {
  return Array.from(document.querySelectorAll("[aria-hidden='true'] > *"), (row) =>
    Array.from(row.children, (word) => word.textContent),
  );
}

test("exposes the full text to assistive technology as one sentence", () => {
  preferReducedMotion(false);
  renderFlaps(statement, 15);

  expect(screen.getByText(statement.join(" "))).toBeInTheDocument();
});

test("keeps each line as a row of words, each word one unbreakable group of capital tiles", () => {
  preferReducedMotion(true);
  renderFlaps(statement, 15);

  expect(rowsOfWords()).toEqual([
    ["I", "BUILD", "SYSTEMS"],
    ["THAT", "STAY", "EASY"],
    ["TO", "CHANGE."],
  ]);
});

test("splits a word longer than the board into groups of at most the column count", () => {
  preferReducedMotion(true);
  renderFlaps(["supercalifragilistic"], 8);

  expect(rowsOfWords()).toEqual([["SUPERCAL", "IFRAGILI", "STIC"]]);
});

test("shows every final letter at once and keeps it under reduced motion", () => {
  preferReducedMotion(true);
  vi.useFakeTimers({ toFake: ["requestAnimationFrame", "performance", "setTimeout"] });
  const tiles = renderFlaps(statement, 15);

  expect(tiles?.textContent).toBe(tilesAtRest);
  vi.advanceTimersByTime(300);
  expect(tiles?.textContent).toBe(tilesAtRest);
});

test("turns through the letters before its own and settles on the text", async () => {
  preferReducedMotion(false);
  const tiles = renderFlaps(["ace"], 3);

  await waitFor(() => expect(tiles?.textContent).toContain("B"));
  await waitFor(() => expect(tiles?.textContent).toBe("ACE"), { timeout: 1000 });
});
