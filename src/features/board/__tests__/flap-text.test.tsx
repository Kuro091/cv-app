import { render, screen, waitFor } from "@testing-library/react";
import { beforeAll, expect, test } from "vite-plus/test";
import { preferReducedMotion, stubMotionPreference } from "@/testing/motion-preference";
import { FlapText } from "../flap-text";

const statement = "I build systems that stay easy to change.";
const tilesAtRest = "IBUILDSYSTEMSTHATSTAYEASYTOCHANGE.";

beforeAll(stubMotionPreference);

function renderFlaps(text: string, columns: number) {
  const { container } = render(
    <FlapText text={text} columns={columns} size="large" tone="ink" animate />,
  );
  return container.querySelector("[aria-hidden='true']");
}

function wordGroups() {
  return Array.from(
    document.querySelectorAll("[aria-hidden='true'] > *"),
    (group) => group.textContent,
  );
}

test("exposes the full text to assistive technology", () => {
  preferReducedMotion(false);
  renderFlaps(statement, 17);

  expect(screen.getByText(statement)).toBeInTheDocument();
});

test("keeps each word as one unbreakable group of capital tiles so rows wrap by word", () => {
  preferReducedMotion(true);
  renderFlaps(statement, 17);

  expect(wordGroups()).toEqual(["I", "BUILD", "SYSTEMS", "THAT", "STAY", "EASY", "TO", "CHANGE."]);
});

test("splits a word longer than the board into groups of at most the column count", () => {
  preferReducedMotion(true);
  renderFlaps("supercalifragilistic", 8);

  expect(wordGroups()).toEqual(["SUPERCAL", "IFRAGILI", "STIC"]);
});

test("shows every final letter at once and keeps it under reduced motion", async () => {
  preferReducedMotion(true);
  const tiles = renderFlaps(statement, 17);

  expect(tiles?.textContent).toBe(tilesAtRest);
  await new Promise((resolve) => setTimeout(resolve, 300));
  expect(tiles?.textContent).toBe(tilesAtRest);
});

test("flips through other letters and settles on the text", async () => {
  preferReducedMotion(false);
  const tiles = renderFlaps(statement, 17);

  await waitFor(() => expect(tiles?.textContent).not.toBe(tilesAtRest));
  await waitFor(() => expect(tiles?.textContent).toBe(tilesAtRest), { timeout: 1500 });
});
