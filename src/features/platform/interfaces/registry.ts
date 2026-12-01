import type { JSX } from "react";
import type { CaseStudy } from "@/content/schema";
import { ConstructionConsole } from "./construction-console";
import { DriverTablet } from "./driver-tablet";

export const interfaces: Partial<Record<CaseStudy["slug"], () => JSX.Element>> = {
  "driver-tablet-app": DriverTablet,
  "construction-office-console": ConstructionConsole,
};
