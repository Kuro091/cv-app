import { screen, within } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import { caseStudies } from "@/content/case-studies";
import { profile } from "@/content/profile";
import { site } from "@/content/site";
import { renderInRouter } from "@/testing/render-in-router";
import { StationBar } from "../station-bar";

const [study] = caseStudies;

const places = [
  { name: "home", path: "/", current: profile.name },
  { name: "résumé", path: "/resume", current: site.labels.resume },
  { name: "platform", path: `/work/${study.slug}`, current: site.labels.departures },
];

function bar() {
  return within(screen.getByRole("navigation", { name: site.labels.stationBar }));
}

test.each(places)("on the $name page the station bar leads everywhere", async ({ path }) => {
  await renderInRouter(<StationBar />, path);

  expect(bar().getByRole("link", { name: profile.name })).toHaveAttribute("href", "/");
  expect(bar().getByRole("link", { name: site.labels.departures })).toHaveAttribute(
    "href",
    "/#departures",
  );
  expect(bar().getByRole("link", { name: site.labels.resume })).toHaveAttribute("href", "/resume");
  expect(bar().getByRole("link", { name: site.labels.informationDesk })).toHaveAttribute(
    "href",
    "/#contact",
  );
});

test.each(places)("the station bar marks where the $name page sits", async ({ path, current }) => {
  await renderInRouter(<StationBar />, path);

  const marked = bar()
    .getAllByRole("link")
    .filter((link) => link.hasAttribute("aria-current"));
  expect(marked.map((link) => link.textContent)).toEqual([current]);
});
