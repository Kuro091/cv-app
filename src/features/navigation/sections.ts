import type { LabelKey } from "@/content/schema";

export type Section = { id: string; label: LabelKey; number: string };

export const homeSections = [
  { id: "start", label: "start", number: "1" },
  { id: "departures", label: "departures", number: "2" },
  { id: "earlier", label: "earlierBoards", number: "3" },
  { id: "side-projects", label: "sideProjects", number: "4" },
  { id: "credentials", label: "credentials", number: "5" },
  { id: "contact", label: "contact", number: "6" },
] as const satisfies readonly Section[];

export const platformSections = [
  { id: "what-it-does", label: "whatItDoes", number: "1" },
  { id: "architecture", label: "architecture", number: "2" },
  { id: "decisions", label: "decisions", number: "3" },
] as const satisfies readonly Section[];
