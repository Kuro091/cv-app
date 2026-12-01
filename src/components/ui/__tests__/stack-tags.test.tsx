import { render, screen, within } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import { StackTags } from "../stack-tags";

test("lists each stack item in order", () => {
  render(<StackTags items={["NestJS", "React", "AI agents"]} />);

  const items = within(screen.getByRole("list")).getAllByRole("listitem");
  expect(items.map((item) => item.textContent)).toEqual(["NestJS", "React", "AI agents"]);
});
