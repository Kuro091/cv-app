import type { JSX } from "react";
import type { CaseStudy } from "@/content/schema";
import { ConstructionConsole } from "./construction-console";
import { DriverTablet } from "./driver-tablet";
import { FacelessStudio } from "./faceless-studio";
import { HelpdeskAutomation } from "./helpdesk-automation";
import { MedicalSalesApp } from "./medical-sales-app";

export const interfaces: Record<CaseStudy["slug"], () => JSX.Element> = {
  "driver-tablet-app": DriverTablet,
  "construction-office-console": ConstructionConsole,
  "ai-helpdesk-automation": HelpdeskAutomation,
  "medical-sales-app": MedicalSalesApp,
  "faceless-studio": FacelessStudio,
};
