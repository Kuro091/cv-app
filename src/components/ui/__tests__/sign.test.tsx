import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import { Sign } from "../sign";

test("shows the platform number on its line color beside the label", () => {
  render(
    <Sign platform={{ number: "2", line: "red" }} tone="live">
      Construction console
    </Sign>,
  );

  expect(screen.getByText("2")).toHaveAttribute("data-line", "red");
  expect(screen.getByText("Construction console")).toBeInTheDocument();
});

test("reads as the label alone when there is no number", () => {
  const { container } = render(<Sign tone="archived">Earlier boards</Sign>);

  expect(container).toHaveTextContent(/^Earlier boards$/);
});
