import { render, screen, waitFor } from "@testing-library/react";
import { beforeAll, expect, test } from "vite-plus/test";
import { profile } from "@/content/profile";
import { preferReducedMotion, stubMotionPreference } from "@/testing/motion-preference";
import { Portrait } from "../portrait";

beforeAll(stubMotionPreference);

// The photo shows once the blank top flap has folded edge-on and the photo's lower flap lies flat.
function photoShows() {
  const blankTop = screen.getByTestId("portrait-blank-top");
  const photoBottom = screen.getByTestId("portrait-photo-bottom");
  return (
    ["", "rotateX(-90deg)"].includes(blankTop.style.transform) &&
    ["", "none", "rotateX(0deg)"].includes(photoBottom.style.transform)
  );
}

test("is named for him", () => {
  preferReducedMotion(true);
  render(<Portrait />);

  expect(screen.getByRole("img", { name: profile.name })).toHaveAttribute("src", profile.portrait);
});

test("shows the photo at once and keeps it still under reduced motion", async () => {
  preferReducedMotion(true);
  render(<Portrait />);

  expect(photoShows()).toBe(true);
  await new Promise((resolve) => setTimeout(resolve, 300));
  expect(photoShows()).toBe(true);
});

test("starts on a blank flap and flips the photo in", async () => {
  preferReducedMotion(false);
  render(<Portrait />);

  await waitFor(() => expect(photoShows()).toBe(false));
  await waitFor(() => expect(photoShows()).toBe(true), { timeout: 2000 });
});
