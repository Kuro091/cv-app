import { render, screen, within } from "@testing-library/react";
import { beforeAll, expect, test, vi } from "vite-plus/test";
import { caseStudies } from "@/content/case-studies";
import { roles } from "@/content/experience";
import { profile } from "@/content/profile";
import { site } from "@/content/site";
import { homeSections } from "@/features/navigation/sections";
import { HomePage } from "../home-page";

beforeAll(() => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    media: query,
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

test("names him and states how he builds", () => {
  render(<HomePage />);

  expect(screen.getByRole("heading", { level: 1, name: profile.name })).toBeInTheDocument();
  expect(screen.getByText(profile.statement)).toBeInTheDocument();
});

test("offers a call and the résumé download", () => {
  render(<HomePage />);

  expect(screen.getAllByRole("link", { name: site.labels.bookCall })[0]).toHaveAttribute(
    "href",
    site.bookingUrl,
  );
  const resume = screen.getByRole("link", { name: site.labels.downloadResume });
  expect(resume).toHaveAttribute("href", "/resume.pdf");
  expect(resume).toHaveAttribute("download");
});

test("shows the current case study in the now boarding row", () => {
  render(<HomePage />);
  const [current] = caseStudies.filter((study) => study.status === "now");

  const row = screen.getByRole("link", { name: new RegExp(site.labels.nowBoarding, "i") });
  expect(row).toHaveTextContent(current.title);
});

test("lists every case study as a departure to its platform", () => {
  render(<HomePage />);
  const departures = within(
    screen.getByRole("region", { name: new RegExp(site.labels.departures) }),
  );

  const hrefs = departures.getAllByRole("link").map((link) => link.getAttribute("href"));
  expect(hrefs).toEqual(caseStudies.map((study) => `/work/${study.slug}`));
});

test("lists every role with its employer on the earlier boards", () => {
  render(<HomePage />);
  const earlier = within(
    screen.getByRole("region", { name: new RegExp(site.labels.earlierBoards) }),
  );

  for (const role of roles) expect(earlier.getByText(role.employer)).toBeInTheDocument();
});

test("has one menu sign per home section", () => {
  render(<HomePage />);
  const menu = within(screen.getByRole("navigation", { name: site.labels.sectionMenu }));

  expect(menu.getAllByRole("link")).toHaveLength(homeSections.length);
  for (const section of homeSections) {
    expect(menu.getByRole("link", { name: site.labels[section.label] })).toHaveAttribute(
      "href",
      `#${section.id}`,
    );
  }
});
