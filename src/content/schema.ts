import { z } from "zod";

const text = z.string().min(1);
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Expected YYYY-MM");
const year = z.int().positive();

const labelKeySchema = z.enum([
  "start",
  "bookCall",
  "downloadResume",
  "informationDesk",
  "nowBoarding",
  "departures",
  "earlierBoards",
  "sideProjects",
  "credentials",
  "contact",
  "askPlaceholder",
  "deskClosed",
  "sectionMenu",
  "now",
  "live",
  "archived",
  "present",
  "email",
  "linkedin",
  "github",
  "resume",
  "home",
  "experience",
  "selectedSystems",
  "certifications",
  "education",
  "languages",
]);

export type LabelKey = z.infer<typeof labelKeySchema>;

export const siteSchema = z.object({
  url: z.url(),
  email: z.email(),
  linkedin: z.url(),
  github: z.url(),
  bookingUrl: z.url(),
  labels: z.record(labelKeySchema, text),
});

export const profileSchema = z.object({
  name: text,
  headline: text,
  statement: text,
  location: text,
  availability: text,
  summary: text,
  languages: z.array(text).min(1),
});

export const roleSchema = z.object({
  id: text,
  employer: text,
  title: text,
  location: text,
  start: month,
  end: month.nullable(),
  summary: text,
  stack: z.array(text).min(1),
});

const architectureNodeSchema = z.object({
  id: text,
  kind: z.enum(["client", "service", "queue", "store", "external"]),
  label: text,
});

const architectureEdgeSchema = z.object({
  from: text,
  to: text,
  kind: z.enum(["request", "message", "stream"]),
});

export const caseStudySchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  title: text,
  domain: text,
  summary: text,
  period: z.object({ start: month, end: month.nullable() }),
  status: z.enum(["now", "live", "archived"]),
  share: text,
  stack: z.array(text).min(1),
  decisions: z.array(z.object({ title: text, why: text })),
  architecture: z.object({
    nodes: z.array(architectureNodeSchema).min(1),
    edges: z.array(architectureEdgeSchema),
  }),
});

export type CaseStudy = z.infer<typeof caseStudySchema>;

export const sideProjectSchema = z.object({
  name: text,
  summary: text,
  url: z.url().optional(),
  stack: z.array(text).min(1),
});

export const certificationSchema = z.object({
  name: text,
  issuer: text,
  year,
  url: z.url(),
});

export const educationSchema = z.object({
  degree: text,
  school: text,
  start: year,
  end: year,
});
