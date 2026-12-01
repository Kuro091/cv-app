import { describe, expect, it } from "vite-plus/test";
import { z } from "zod";
import { caseStudies } from "../case-studies";
import { certifications, education } from "../credentials";
import { roles } from "../experience";
import { profile } from "../profile";
import {
  caseStudySchema,
  certificationSchema,
  educationSchema,
  profileSchema,
  roleSchema,
  sideProjectSchema,
  siteSchema,
} from "../schema";
import { sideProjects } from "../side-projects";
import { site } from "../site";

const allContent = { site, profile, roles, caseStudies, sideProjects, certifications, education };

function stringsIn(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(stringsIn);
  if (typeof value === "object" && value !== null) return Object.values(value).flatMap(stringsIn);
  return [];
}

describe("content", () => {
  it("every content file parses", () => {
    expect(siteSchema.parse(site)).toEqual(site);
    expect(profileSchema.parse(profile)).toEqual(profile);
    expect(z.array(roleSchema).parse(roles)).toEqual(roles);
    expect(z.array(caseStudySchema).parse(caseStudies)).toEqual(caseStudies);
    expect(z.array(sideProjectSchema).parse(sideProjects)).toEqual(sideProjects);
    expect(z.array(certificationSchema).parse(certifications)).toEqual(certifications);
    expect(z.array(educationSchema).parse(education)).toEqual(education);
  });

  it("case studies never name an employer", () => {
    const employers = [
      ...roles.map((role) => role.employer),
      "Ekkt",
      "EKT",
      "Boston Scientific",
      "Compass",
      "FutureVision",
    ].map((name) => name.toLowerCase());

    const leaks = caseStudies.flatMap((study) => {
      const text = JSON.stringify(study).toLowerCase();
      return employers
        .filter((employer) => text.includes(employer))
        .map((employer) => `${study.slug}: ${employer}`);
    });
    expect(leaks).toEqual([]);
  });

  it("no metrics in any copy", () => {
    const metric = /\d+\s?%|\d+\+/;
    const withMetrics = stringsIn(allContent).filter((text) => metric.test(text));
    expect(withMetrics).toEqual([]);
  });

  it("slugs are unique kebab-case", () => {
    const slugs = caseStudies.map((study) => study.slug);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("one role and one case study are current", () => {
    const currentRoles = roles.filter((role) => role.end === null);
    expect(currentRoles.map((role) => role.employer)).toEqual(["Ekkt Group"]);
    expect(caseStudies.filter((study) => study.status === "now")).toHaveLength(1);
  });

  it("lists roles newest first, the current role at the top", () => {
    const byEnd = roles.map((role) => role.end ?? "present");
    const sorted = [...byEnd].sort((a, b) => b.localeCompare(a));
    expect(byEnd).toEqual(sorted);
  });
});

describe("case-study decisions and architecture", () => {
  it.each(caseStudies)("$slug explains three to five decisions", ({ decisions }) => {
    expect(decisions.length).toBeGreaterThanOrEqual(3);
    expect(decisions.length).toBeLessThanOrEqual(5);
  });

  it.each(caseStudies)("$slug draws six to fourteen uniquely named nodes", ({ architecture }) => {
    const ids = architecture.nodes.map((node) => node.id);
    expect(ids.length).toBeGreaterThanOrEqual(6);
    expect(ids.length).toBeLessThanOrEqual(14);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(caseStudies)(
    "$slug joins only existing nodes and leaves none alone",
    ({ architecture }) => {
      const ids = architecture.nodes.map((node) => node.id);
      const ends = architecture.edges.flatMap((edge) => [edge.from, edge.to]);
      expect(ends.filter((end) => !ids.includes(end))).toEqual([]);
      expect(ids.filter((id) => !ends.includes(id))).toEqual([]);
    },
  );

  it("the schema refuses an edge to a missing node and a node on no edge", () => {
    const [study] = caseStudies;
    const { nodes, edges } = study.architecture;
    const dangling = {
      ...study,
      architecture: {
        nodes,
        edges: [...edges, { from: nodes[0].id, to: "missing", kind: "request" }],
      },
    };
    const lonely = {
      ...study,
      architecture: {
        nodes: [...nodes, { id: "lonely", kind: "store", label: "Lonely store" }],
        edges,
      },
    };
    expect(caseStudySchema.safeParse(dangling).success).toBe(false);
    expect(caseStudySchema.safeParse(lonely).success).toBe(false);
  });
});
