import { expect, test } from "vite-plus/test";
import { layoutFlaps } from "../layout-flaps";

const statement = "I build systems that stay easy to change.";

test("wraps the statement by whole words in capitals", () => {
  expect(layoutFlaps(statement, 17)).toEqual(["I BUILD SYSTEMS", "THAT STAY EASY TO", "CHANGE."]);
});

test("keeps every word whole on a narrow board", () => {
  const rows = layoutFlaps(statement, 9);

  expect(rows.every((row) => row.length <= 9)).toBe(true);
  expect(rows.join(" ")).toBe(statement.toUpperCase());
});

test("splits a word longer than the board across rows", () => {
  expect(layoutFlaps("supercalifragilistic", 8)).toEqual(["SUPERCAL", "IFRAGILI", "STIC"]);
});
