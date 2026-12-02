import { screen, within } from "@testing-library/react";
import { beforeAll, expect, test } from "vite-plus/test";
import { caseStudies } from "@/content/case-studies";
import { certifications } from "@/content/credentials";
import { menuBar, videoPlayer } from "@/content/interface-samples";
import { sideProjects } from "@/content/side-projects";
import { roles } from "@/content/experience";
import { profile } from "@/content/profile";
import { site } from "@/content/site";
import { homeSections } from "@/features/navigation/sections";
import {
  scrollEverythingIntoView,
  stubIntersectionObserver,
} from "@/testing/intersection-observer";
import { stubMotionPreference } from "@/testing/motion-preference";
import { renderInRouter } from "@/testing/render-in-router";
import { HomePage } from "../home-page";

beforeAll(() => {
  stubMotionPreference();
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

const pictogramIn = (element: Element) => element.querySelector("svg[aria-hidden='true']");

test("each departure shows its domain pictogram, hidden from assistive technology", async () => {
  await renderInRouter(<HomePage />);
  const departures = within(
    screen.getByRole("region", { name: new RegExp(site.labels.departures) }),
  );

  for (const link of departures.getAllByRole("link")) expect(pictogramIn(link)).not.toBeNull();
});

test("each board section heading carries a pictogram hidden from assistive technology", async () => {
  await renderInRouter(<HomePage />);
  const [, ...boardSections] = homeSections;

  for (const section of boardSections) {
    const heading = screen.getByRole("heading", { level: 2, name: site.labels[section.label] });
    expect(pictogramIn(heading)).not.toBeNull();
  }
});

test("email, LinkedIn and GitHub links each carry their pictogram", async () => {
  await renderInRouter(<HomePage />);
  const contact = within(screen.getByRole("region", { name: site.labels.contact }));

  for (const label of [site.labels.email, site.labels.linkedin, site.labels.github]) {
    expect(pictogramIn(contact.getByRole("link", { name: new RegExp(label) }))).not.toBeNull();
  }
});

test("the first screen shows his portrait, named for him", async () => {
  await renderInRouter(<HomePage />);
  const start = within(screen.getByRole("region", { name: site.labels.start }));

  expect(start.getByRole("img", { name: profile.name })).toHaveAttribute("src", profile.portrait);
});

test("the line map behind the first screen runs one line per case study", async () => {
  await renderInRouter(<HomePage />);
  const start = screen.getByRole("region", { name: site.labels.start });
  const map = within(start).getByTestId("line-map");

  const lines = Array.from(map.querySelectorAll("[data-line]"), (line) =>
    line.getAttribute("data-line"),
  );
  expect(lines).toEqual(caseStudies.map((study) => study.line));
});

const boardHeadings = () =>
  homeSections
    .slice(1)
    .map((section) => screen.getByRole("heading", { level: 2, name: site.labels[section.label] }));

test("board section headings start closed and flip open as they come into view", async () => {
  stubIntersectionObserver();
  await renderInRouter(<HomePage />);

  for (const heading of boardHeadings()) expect(heading).toHaveAttribute("data-flap", "closed");
  scrollEverythingIntoView();
  for (const heading of boardHeadings()) expect(heading).toHaveAttribute("data-flap", "open");
});

const region = (label: string) => within(screen.getByRole("region", { name: label }));

test("each credential shows its badge, name, issuer and year, linked to its verification page", async () => {
  await renderInRouter(<HomePage />);
  const credentials = region(site.labels.credentials);

  for (const certification of certifications) {
    const link = credentials.getByRole("link", { name: new RegExp(certification.name) });
    expect(link).toHaveAttribute("href", certification.url);
    expect(link).toHaveTextContent(certification.issuer);
    expect(link).toHaveTextContent(String(certification.year));
    const badge = link.querySelector("img");
    expect(badge).toHaveAttribute("src", certification.badge.src);
    expect(badge).toHaveAttribute("width");
    expect(badge).toHaveAttribute("loading", "lazy");
  }
});

test("each side project leads with a picture: a screenshot with its alt text, or a recreated drawing", async () => {
  await renderInRouter(<HomePage />);
  const projects = region(site.labels.sideProjects);
  const [cvaPreview] = sideProjects;

  if (cvaPreview.visual.kind !== "screenshot")
    throw new Error("Expected the CVA Preview screenshot");
  expect(projects.getByRole("img", { name: cvaPreview.visual.alt })).toHaveAttribute(
    "src",
    cvaPreview.visual.src,
  );
  for (const summary of [menuBar.summary, videoPlayer.summary]) {
    expect(projects.getByRole("img", { name: summary })).toBeInTheDocument();
  }
  expect(projects.getAllByText(site.labels.recreatedNote)).toHaveLength(2);
  for (const project of sideProjects.filter((candidate) => candidate.icon)) {
    expect(
      projects.getByRole("heading", { name: project.name }).querySelector("img"),
    ).toHaveAttribute("src", project.icon?.src);
  }
});

test("each departure carries a small preview of its recreated interface, hidden from assistive technology", async () => {
  await renderInRouter(<HomePage />);
  const departures = region(site.labels.departures);

  for (const [index, link] of departures.getAllByRole("link").entries()) {
    const preview = link.querySelector("[data-preview]");
    expect(preview).toHaveAttribute("aria-hidden", "true");
    expect(preview).toHaveAttribute("inert");
    expect(preview?.querySelector("figure")).not.toBeNull();
    expect(link).toHaveAccessibleName(expect.stringContaining(caseStudies[index].title));
    expect(link).not.toHaveAccessibleName(expect.stringContaining(site.labels.recreatedNote));
  }
});

test("contact closes the board: availability, a call, email, LinkedIn and GitHub, and the corgi waves the visitor off", async () => {
  await renderInRouter(<HomePage />);
  const contact = region(site.labels.contact);

  expect(contact.getByText(profile.availability)).toBeInTheDocument();
  expect(contact.getByRole("link", { name: new RegExp(site.labels.bookCall) })).toHaveAttribute(
    "href",
    site.bookingUrl,
  );
  expect(
    contact.getByRole("heading", { level: 3, name: site.labels.endOfTheLine }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("region", { name: site.labels.contact }).querySelector("[data-corgi-wave]"),
  ).not.toBeNull();
});
