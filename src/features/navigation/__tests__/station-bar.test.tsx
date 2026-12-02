import { screen, within } from "@testing-library/react";
import { beforeAll, expect, test, vi } from "vite-plus/test";
import { caseStudies } from "@/content/case-studies";
import { profile } from "@/content/profile";
import { site } from "@/content/site";
import { HomePage } from "@/features/board/home-page";
import { PlatformPage } from "@/features/platform/platform-page";
import { ResumeSheet } from "@/features/resume/resume-sheet";
import { stubMotionPreference } from "@/testing/motion-preference";
import { renderInRouter } from "@/testing/render-in-router";

beforeAll(() => {
  stubMotionPreference();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

const [study] = caseStudies;

const pages = [
  { name: "home", page: <HomePage />, path: "/", current: profile.name },
  { name: "résumé", page: <ResumeSheet />, path: "/resume", current: site.labels.resume },
  {
    name: "platform",
    page: <PlatformPage study={study} />,
    path: `/work/${study.slug}`,
    current: site.labels.departures,
  },
];

test.each(pages)("the $name page opens under the station bar", async ({ page, path }) => {
  await renderInRouter(page, path);
  const bar = within(screen.getByRole("navigation", { name: site.labels.stationBar }));

  expect(bar.getByRole("link", { name: profile.name })).toHaveAttribute("href", "/");
  expect(bar.getByRole("link", { name: site.labels.departures })).toHaveAttribute(
    "href",
    "/#departures",
  );
  expect(bar.getByRole("link", { name: site.labels.resume })).toHaveAttribute("href", "/resume");
  expect(bar.getByRole("link", { name: site.labels.informationDesk })).toHaveAttribute(
    "href",
    "/#contact",
  );
});

test.each(pages)(
  "the station bar marks where the $name page sits",
  async ({ page, path, current }) => {
    await renderInRouter(page, path);
    const bar = within(screen.getByRole("navigation", { name: site.labels.stationBar }));

    const marked = bar.getAllByRole("link").filter((link) => link.hasAttribute("aria-current"));
    expect(marked.map((link) => link.textContent)).toEqual([current]);
  },
);
