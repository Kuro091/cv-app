import { existsSync } from "node:fs";
import { describe, expect, it } from "vite-plus/test";
import { z } from "zod";
import { caseStudies } from "../case-studies";
import { certifications, education } from "../credentials";
import { roles } from "../experience";
import {
  constructionConsole,
  driverTablet,
  facelessStudio,
  helpdeskAutomation,
  medicalSalesApp,
  claudeSounds,
  videoPlayer,
} from "../interface-samples";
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
import { employerNames } from "@/testing/employer-names";

const allContent = {
  site,
  profile,
  roles,
  caseStudies,
  sideProjects,
  certifications,
  education,
  driverTablet,
  constructionConsole,
  helpdeskAutomation,
  medicalSalesApp,
  facelessStudio,
  claudeSounds,
  videoPlayer,
};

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
    const leaks = caseStudies.flatMap((study) => {
      const text = JSON.stringify(study).toLowerCase();
      return employerNames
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

  it("no emoji in any copy", () => {
    const withEmoji = stringsIn(allContent).filter((text) =>
      /\p{Extended_Pictographic}/u.test(text),
    );
    expect(withEmoji).toEqual([]);
  });

  it("every image the content names is self-hosted under public", () => {
    const images = [
      ...certifications.map((certification) => certification.badge.src),
      ...sideProjects.flatMap((project) => [
        ...(project.icon ? [project.icon.src] : []),
        ...(project.visual.kind === "screenshot" ? [project.visual.src] : []),
      ]),
    ];
    const missing = images.filter((src) => !existsSync(`public${src}`));
    expect(missing).toEqual([]);
  });

  it("every case study runs on a line color of its own", () => {
    const lines = caseStudies.map((study) => study.line);
    expect(new Set(lines).size).toBe(caseStudies.length);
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

describe("case-study architecture schema", () => {
  const [study] = caseStudies;
  const { nodes, edges } = study.architecture;

  function issuesOf(architecture: unknown) {
    const result = caseStudySchema.safeParse({ ...study, architecture });
    return result.error?.issues.map((issue) => issue.message);
  }

  it("refuses an edge to a missing node", () => {
    const dangling = [...edges, { from: nodes[0].id, to: "missing", kind: "request" }];
    expect(issuesOf({ nodes, edges: dangling })).toEqual(["Every edge joins two existing nodes"]);
  });

  it("refuses a node on no edge", () => {
    const lonely = [...nodes, { id: "lonely", kind: "store", label: "Lonely store" }];
    expect(issuesOf({ nodes: lonely, edges })).toEqual(["Every node is on an edge"]);
  });
});

describe("case-study decision schema", () => {
  const [study] = caseStudies;

  it("refuses a decision that calls at a node outside its architecture", () => {
    const [first, ...rest] = study.decisions;
    const decisions = [{ ...first, nodes: [...first.nodes, "missing"] }, ...rest];
    const result = caseStudySchema.safeParse({ ...study, decisions });
    expect(result.error?.issues.map((issue) => issue.message)).toEqual([
      "Every decision calls at nodes of its architecture",
    ]);
  });
});
