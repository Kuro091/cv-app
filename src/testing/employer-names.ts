import { roles } from "@/content/experience";

export const employerNames = [
  ...roles.map((role) => role.employer),
  "Ekkt",
  "EKT",
  "FutureVision",
].map((name) => name.toLowerCase());
