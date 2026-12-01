import { roles } from "@/content/experience";

export const employerNames = [
  ...roles.map((role) => role.employer),
  "Ekkt",
  "EKT",
  "Boston Scientific",
  "Compass",
  "FutureVision",
].map((name) => name.toLowerCase());
