import { describe, expect, it } from "vite-plus/test";
import { cn } from "./cn";

describe("cn", () => {
  it("lets a later Tailwind class override a conflicting earlier one", () => {
    expect(cn("px-2 text-sm", false, ["px-4"])).toBe("text-sm px-4");
  });
});
