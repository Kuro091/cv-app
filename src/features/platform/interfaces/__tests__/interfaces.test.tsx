import { render, screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import { caseStudies } from "@/content/case-studies";
import { site } from "@/content/site";
import { employerNames } from "@/testing/employer-names";
import { interfaces } from "../registry";

const registered = caseStudies.flatMap((study) => {
  const Interface = interfaces[study.slug];
  return Interface ? [{ slug: study.slug, Interface }] : [];
});

test("every registered interface belongs to a case study", () => {
  expect(registered.map(({ slug }) => slug)).toEqual(Object.keys(interfaces));
  expect(registered).not.toHaveLength(0);
});

test.each(registered)(
  "$slug is captioned as a recreation and names no employer",
  ({ Interface }) => {
    const { container } = render(<Interface />);

    expect(screen.getByRole("figure")).toContainElement(
      screen.getByText(site.labels.recreatedNote),
    );
    const illustration = screen.getByRole("img");
    expect(illustration).toHaveAccessibleName();
    const text = [container.textContent, illustration.getAttribute("aria-label")]
      .join(" ")
      .toLowerCase();
    expect(employerNames.filter((name) => text.includes(name))).toEqual([]);
  },
);
