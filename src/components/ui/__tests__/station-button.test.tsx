import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vite-plus/test";
import { StationButton } from "../station-button";

test("renders a link when href is given", () => {
  render(
    <StationButton variant="primary" href="mailto:someone@example.com">
      Book a call
    </StationButton>,
  );

  expect(screen.getByRole("link", { name: "Book a call" })).toHaveAttribute(
    "href",
    "mailto:someone@example.com",
  );
});

test("renders a button otherwise", async () => {
  const user = userEvent.setup();
  const onClick = vi.fn<() => void>();
  render(
    <StationButton variant="outline" onClick={onClick}>
      Ask the desk
    </StationButton>,
  );

  await user.tab();
  expect(screen.getByRole("button", { name: "Ask the desk" })).toHaveFocus();
  await user.keyboard("{Enter}");

  expect(onClick).toHaveBeenCalledOnce();
});
