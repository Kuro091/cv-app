import { screen, within } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import { caseStudies } from "@/content/case-studies";
import { features } from "@/content/features";
import { profile } from "@/content/profile";
import { site } from "@/content/site";
import { FeatureFlags } from "@/features/flags/feature-flags";
import { InformationDesk } from "@/features/information-desk/desk-panel";
import { renderInRouter } from "@/testing/render-in-router";
import { StationBar } from "../station-bar";

const [study] = caseStudies;

const places = [
  { name: "home", path: "/", current: [] },
  { name: "résumé", path: "/resume", current: [site.labels.resume] },
  { name: "platform", path: `/work/${study.slug}`, current: [site.labels.departures] },
];

function bar() {
  return within(screen.getByRole("navigation", { name: site.labels.stationBar }));
}

test("on the home page the station bar gives the location where other pages name him", async () => {
  await renderInRouter(<StationBar />, "/");

  expect(bar().getByText(profile.location)).toBeInTheDocument();
  expect(bar().queryByRole("link", { name: profile.name })).toBeNull();
});

test.each(places.slice(1))(
  "on the $name page the station bar's name leads home",
  async ({ path }) => {
    await renderInRouter(<StationBar />, path);

    expect(bar().getByRole("link", { name: profile.name })).toHaveAttribute("href", "/");
    expect(bar().queryByText(profile.location)).toBeNull();
  },
);

test.each(places)("on the $name page the station bar leads everywhere", async ({ path }) => {
  await renderInRouter(<StationBar />, path);

  expect(bar().getByRole("link", { name: site.labels.departures })).toHaveAttribute(
    "href",
    "/#departures",
  );
  expect(bar().getByRole("link", { name: site.labels.resume })).toHaveAttribute("href", "/resume");
});

test("the station bar has no information desk stop while the desk is switched off", async () => {
  await renderInRouter(
    <FeatureFlags value={{ ...features, informationDesk: false }}>
      <InformationDesk>
        <StationBar />
      </InformationDesk>
    </FeatureFlags>,
  );

  expect(bar().queryByRole("link", { name: site.labels.informationDesk })).toBeNull();
});

test("with the desk on, its stop still leads to the contact board where scripts do not run", async () => {
  await renderInRouter(
    <FeatureFlags value={{ ...features, informationDesk: true }}>
      <InformationDesk>
        <StationBar />
      </InformationDesk>
    </FeatureFlags>,
  );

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
  expect(marked.map((link) => link.textContent)).toEqual(current);
});
