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
  "endOfTheLine",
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
  "experience",
  "selectedSystems",
  "certifications",
  "education",
  "languages",
  "whatItDoes",
  "architecture",
  "architectureDrawing",
  "architectureScene",
  "decisions",
  "share",
  "stack",
  "backToDepartures",
  "previousDeparture",
  "nextDeparture",
  "stationBar",
  "signal",
  "callsAt",
  "nodeClient",
  "nodeService",
  "nodeQueue",
  "nodeStore",
  "nodeExternal",
  "edgeRequest",
  "edgeMessage",
  "edgeStream",
  "notFound",
  "platform",
  "recreatedNote",
  "corgiName",
  "corgiHint",
  "corgiMenu",
  "corgiTrick",
  "corgiBark",
  "corgiSit",
  "corgiSpin",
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
  portrait: text,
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

const architectureSchema = z
  .object({
    nodes: z.array(architectureNodeSchema).min(6).max(14),
    edges: z.array(architectureEdgeSchema),
  })
  .refine(
    ({ nodes }) => new Set(nodes.map((node) => node.id)).size === nodes.length,
    "Node ids are unique",
  )
  .refine(({ nodes, edges }) => {
    const ids = new Set(nodes.map((node) => node.id));
    return edges.every((edge) => ids.has(edge.from) && ids.has(edge.to));
  }, "Every edge joins two existing nodes")
  .refine(
    ({ nodes, edges }) =>
      nodes.every((node) => edges.some((edge) => edge.from === node.id || edge.to === node.id)),
    "Every node is on an edge",
  );

export type Architecture = z.infer<typeof architectureSchema>;

const decisionSchema = z.object({
  title: text,
  why: text,
  pictogram: z.enum([
    "queue",
    "replay",
    "cache",
    "component",
    "socket",
    "contract",
    "compare",
    "address",
    "shape",
    "marker",
    "pointer",
    "stop",
    "check",
    "schema",
    "query",
    "admin",
    "offload",
    "update",
    "approval",
    "budget",
    "worker",
    "recording",
  ]),
  nodes: z.array(text).min(1),
});

export type Decision = z.infer<typeof decisionSchema>;

export const caseStudySchema = z
  .object({
    slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    title: text,
    domain: text,
    summary: text,
    period: z.object({ start: month, end: month.nullable() }),
    status: z.enum(["now", "live", "archived"]),
    line: z.enum(["teal", "red", "blue", "green", "violet"]),
    pictogram: z.enum(["truck", "crane", "robot", "stethoscope", "film"]),
    share: text,
    stack: z.array(text).min(1),
    decisions: z.array(decisionSchema).min(3).max(5),
    architecture: architectureSchema,
  })
  .refine(({ decisions, architecture }) => {
    const ids = new Set(architecture.nodes.map((node) => node.id));
    return decisions.every((decision) => decision.nodes.every((id) => ids.has(id)));
  }, "Every decision calls at nodes of its architecture");

export type CaseStudy = z.infer<typeof caseStudySchema>;
export type Line = CaseStudy["line"];

const imageSchema = z.object({
  src: z.string().regex(/^\/images\/[\w/-]+\.(webp|svg)$/, "Expected a self-hosted image"),
  width: z.int().positive(),
  height: z.int().positive(),
});

const projectVisualSchema = z.discriminatedUnion("kind", [
  imageSchema.extend({ kind: z.literal("screenshot"), alt: text }),
  z.object({ kind: z.literal("recreated"), drawing: z.enum(["menuBar", "videoPlayer"]) }),
]);

export type ProjectVisual = z.infer<typeof projectVisualSchema>;

export const sideProjectSchema = z.object({
  name: text,
  summary: text,
  url: z.url().optional(),
  stack: z.array(text).min(1),
  icon: imageSchema.optional(),
  visual: projectVisualSchema,
});

export const certificationSchema = z.object({
  name: text,
  issuer: text,
  year,
  url: z.url(),
  badge: imageSchema,
});

export const educationSchema = z.object({
  degree: text,
  school: text,
  start: year,
  end: year,
});
