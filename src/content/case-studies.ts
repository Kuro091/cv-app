import { z } from "zod";
import { caseStudySchema } from "./schema";

export const caseStudies = z.array(caseStudySchema).parse([
  {
    slug: "driver-tablet-app",
    title: "Offline-first driver tablet app",
    domain: "Waste logistics",
    summary:
      "Gives waste-collection drivers a tablet app with a live map of vehicle positions that keeps working without network. Changes made offline wait in a local queue and replay safely, without duplicates, once the connection returns.",
    period: { start: "2023-12", end: null },
    status: "now",
    share: "Built most of the app and its offline sync.",
    stack: [
      "React",
      "Workbox",
      "Dexie",
      "IndexedDB",
      "Socket.IO",
      "OpenLayers",
      "Redux Toolkit",
      "RTK Query",
      "Web Components",
    ],
    decisions: [],
    architecture: {
      nodes: [{ id: "tablet-app", kind: "client", label: "Driver tablet app" }],
      edges: [],
    },
  },
  {
    slug: "construction-office-console",
    title: "Construction office console",
    domain: "Construction",
    summary:
      'Gives construction office staff a modern console that runs inside a ten-year-old PHP business system, without rewriting that system. When two people edit the same record, the second one chooses "keep theirs" or "use mine".',
    period: { start: "2026-11", end: null },
    status: "live",
    share: "Built nearly all of the console.",
    stack: [
      "React",
      "TanStack Router",
      "TanStack Query",
      "TanStack Form",
      "TanStack Table",
      "OpenAPI",
      "Web Components",
    ],
    decisions: [],
    architecture: {
      nodes: [{ id: "office-console", kind: "client", label: "Office console" }],
      edges: [],
    },
  },
  {
    slug: "ai-helpdesk-automation",
    title: "AI helpdesk and back-office automation",
    domain: "Back-office automation",
    summary:
      "Reads incoming helpdesk tickets and chat messages, has an AI agent triage them, and files each one as a task for the right team. Further workflows keep staff and invoicing data in sync between business systems.",
    period: { start: "2026-04", end: "2026-11" },
    status: "live",
    share: "Designed and built every workflow.",
    stack: ["n8n", "LangChain", "Azure OpenAI"],
    decisions: [],
    architecture: {
      nodes: [{ id: "triage-workflow", kind: "service", label: "Triage workflow" }],
      edges: [],
    },
  },
  {
    slug: "medical-sales-app",
    title: "Sales app for medical-device representatives",
    domain: "Medical-device sales",
    summary:
      "A mobile app for medical-device sales representatives, with company sign-in, push notifications and over-the-air updates. Its GraphQL backend turns unstructured source data into a clean API and runs on Kubernetes on AWS.",
    period: { start: "2023-08", end: "2024-06" },
    status: "archived",
    share: "Built close to half of it, mainly the backend and its Kubernetes deployment.",
    stack: [
      "React Native",
      "Microsoft Entra",
      "NestJS",
      "GraphQL",
      "Prisma",
      "Kysely",
      "PostgreSQL",
      "Kubernetes",
      "AWS",
      "k6",
    ],
    decisions: [],
    architecture: {
      nodes: [{ id: "sales-app", kind: "client", label: "Sales app" }],
      edges: [],
    },
  },
  {
    slug: "faceless-studio",
    title: "Faceless Studio",
    domain: "Video production",
    summary:
      "An internal studio that produces narrated, cut-out animated story videos through an agent-driven pipeline, with approval gates where a person signs off. Durable workflows carry each video from script to voice to a lip-synced render.",
    period: { start: "2026-11", end: null },
    status: "live",
    share: "Designed and built all of it.",
    stack: [
      "Claude Agent SDK",
      "Hatchet",
      "ElevenLabs",
      "Remotion",
      "pgvector",
      "oRPC",
      "NestJS",
      "TanStack Router",
    ],
    decisions: [],
    architecture: {
      nodes: [{ id: "video-pipeline", kind: "service", label: "Video pipeline" }],
      edges: [],
    },
  },
]);
