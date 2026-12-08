import type { JSX } from "react";
import type { CaseStudy } from "@/content/schema";
import { ConstructionConsole } from "./construction-console";
import { DriverTablet } from "./driver-tablet";
import { FacelessStudio, FacelessStudioFilms } from "./faceless-studio";
import { HelpdeskAutomation } from "./helpdesk-automation";
import { CompensationPlanning } from "./compensation-planning";
import { MedicalSalesApp } from "./medical-sales-app";
import { PreschoolLearning } from "./preschool-learning";

export const interfaces: Record<CaseStudy["slug"], () => JSX.Element> = {
  "driver-tablet-app": DriverTablet,
  "construction-office-console": ConstructionConsole,
  "ai-helpdesk-automation": HelpdeskAutomation,
  "medical-sales-app": MedicalSalesApp,
  "faceless-studio": FacelessStudio,
  "preschool-learning-platform": PreschoolLearning,
  "compensation-planning-tool": CompensationPlanning,
};

// Real output shown on the platform page only, never in the departure row's preview.
export const galleries: Partial<Record<CaseStudy["slug"], () => JSX.Element>> = {
  "faceless-studio": FacelessStudioFilms,
};
