import { createContext, use } from "react";
import { type Feature, features } from "@/content/features";

// The build's own flags by default; a provider can stand in another set, as tests do for both states.
export const FeatureFlags = createContext(features);

export function useFeature(feature: Feature): boolean {
  return use(FeatureFlags)[feature];
}
