import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import { Sign } from "../sign";

test("shows the platform number beside the label", () => {
  render(
    <Sign number="2" tone="live">
      Construction console
    </Sign>,
  );

  expect(screen.getByText("2")).toBeInTheDocument();
  expect(screen.getByText("Construction console")).toBeInTheDocument();
});

test("reads as the label alone when there is no number", () => {
  const { container } = render(<Sign tone="archived">Earlier boards</Sign>);

  expect(container).toHaveTextContent(/^Earlier boards$/);
});
