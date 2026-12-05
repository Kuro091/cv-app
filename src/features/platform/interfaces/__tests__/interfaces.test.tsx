import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import { caseStudies } from "@/content/case-studies";
import { site } from "@/content/site";
import { employerNames } from "@/testing/employer-names";
import { interfaces } from "../registry";

const registered = caseStudies.map((study) => ({
  slug: study.slug,
  Interface: interfaces[study.slug],
}));

test("every case study has exactly one registered interface", () => {
  expect(new Set(Object.keys(interfaces))).toEqual(new Set(caseStudies.map((study) => study.slug)));
});

test.each(registered)(
  "$slug is captioned as a recreation and names no employer",
  ({ Interface }) => {
    const { container } = render(<Interface />);

    expect(screen.getByText(site.labels.recreatedNote).closest("figure")).not.toBeNull();
    for (const picture of screen.getAllByRole("img")) {
      expect(picture).toHaveAccessibleName();
    }
    // The markup holds the visible text plus every picture's alt text and label.
    const text = container.innerHTML.toLowerCase();
    expect(employerNames.filter((name) => text.includes(name))).toEqual([]);
  },
);
