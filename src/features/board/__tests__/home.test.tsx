import { fireEvent, screen, within } from "@testing-library/react";
import { beforeAll, expect, test, vi } from "vite-plus/test";
import { caseStudies } from "@/content/case-studies";
import { roles } from "@/content/experience";
import { profile } from "@/content/profile";
import { site } from "@/content/site";
import { homeSections } from "@/features/navigation/sections";
import { renderInRouter } from "@/testing/render-in-router";
import { HomePage } from "../home-page";

beforeAll(() => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    media: query,
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});

test("names him and states how he builds", async () => {
  await renderInRouter(<HomePage />);

  expect(screen.getByRole("heading", { level: 1, name: profile.name })).toBeInTheDocument();
  expect(screen.getByText(profile.statement)).toBeInTheDocument();
});

test("offers a call and the résumé download", async () => {
  await renderInRouter(<HomePage />);

  expect(screen.getAllByRole("link", { name: site.labels.bookCall })[0]).toHaveAttribute(
    "href",
    site.bookingUrl,
  );
  const resume = screen.getByRole("link", { name: site.labels.downloadResume });
  expect(resume).toHaveAttribute("href", "/resume.pdf");
  expect(resume).toHaveAttribute("download");
});

test("shows the current case study in the now boarding row", async () => {
  await renderInRouter(<HomePage />);
  const [current] = caseStudies.filter((study) => study.status === "now");

  const row = screen.getByRole("link", { name: new RegExp(site.labels.nowBoarding, "i") });
  expect(row).toHaveTextContent(current.title);
});

test("lists every case study as a departure to its platform", async () => {
  await renderInRouter(<HomePage />);
  const departures = within(
    screen.getByRole("region", { name: new RegExp(site.labels.departures) }),
  );

  const links = departures.getAllByRole("link");
  expect(links.map((link) => link.getAttribute("href"))).toEqual(
    caseStudies.map((study) => `/work/${study.slug}`),
  );
  for (const [index, link] of links.entries()) {
    expect(link).toHaveTextContent(`${site.labels.platform} ${index + 1}`);
  }
});

test("lists every role with its employer on the earlier boards", async () => {
  await renderInRouter(<HomePage />);
  const earlier = within(
    screen.getByRole("region", { name: new RegExp(site.labels.earlierBoards) }),
  );

  for (const role of roles) expect(earlier.getByText(role.employer)).toBeInTheDocument();
});

test("has one menu sign per home section", async () => {
  await renderInRouter(<HomePage />);
  const menu = within(screen.getByRole("navigation", { name: site.labels.sectionMenu }));

  expect(menu.getAllByRole("link")).toHaveLength(homeSections.length);
  for (const section of homeSections) {
    expect(menu.getByRole("link", { name: site.labels[section.label] })).toHaveAttribute(
      "href",
      `#${section.id}`,
    );
  }
});

test("jumping to a section from the menu sends the corgi trotting off its first-screen spot", async () => {
  await renderInRouter(<HomePage />);
  const menu = within(screen.getByRole("navigation", { name: site.labels.sectionMenu }));
  const start = within(screen.getByRole("region", { name: site.labels.start }));
  expect(start.getByRole("button", { name: site.labels.corgiName })).toBeInTheDocument();

  fireEvent.click(menu.getByRole("link", { name: site.labels.contact }));

  expect(screen.queryByRole("button", { name: site.labels.corgiName })).not.toBeInTheDocument();
  expect(document.querySelector("svg[data-pose='trot']")).not.toBeNull();
});
