import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";
import { cn } from "./cn";

describe("cn", () => {
  it("lets a later Tailwind class override a conflicting earlier one", () => {
    expect(cn("px-2 text-sm", false, ["px-4"])).toBe("text-sm px-4");
  });

  it("gives a rendered element the merged class list", () => {
    render(<p className={cn("px-2", "px-4")}>Merged</p>);
    expect(screen.getByText("Merged")).toBeInTheDocument();
    expect(screen.getByText("Merged")).toHaveClass("px-4", { exact: true });
  });
});
