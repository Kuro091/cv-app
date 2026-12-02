import type { LabelKey } from "./schema";

export type Section = { id: string; label: LabelKey };

export const mainContentId = "content";

export const homeSections = [
  { id: "start", label: "start" },
  { id: "departures", label: "departures" },
  { id: "experience", label: "experience" },
  { id: "side-projects", label: "sideProjects" },
  { id: "credentials", label: "credentials" },
  { id: "contact", label: "contact" },
] as const satisfies readonly Section[];

export const platformSections = [
  { id: "what-it-does", label: "whatItDoes" },
  { id: "architecture", label: "architecture" },
  { id: "decisions", label: "decisions" },
] as const satisfies readonly Section[];

export type HomeSectionId = (typeof homeSections)[number]["id"];

export const departuresId: HomeSectionId = "departures";
