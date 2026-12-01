import { useHydrated } from "@tanstack/react-router";
import { useMemo } from "react";

const canCreateWebGL2 = () => document.createElement("canvas").getContext("webgl2") !== null;

// False while prerendering and hydrating, so the server and the first client render agree.
export function useWebGL(): boolean {
  const hydrated = useHydrated();
  return useMemo(() => hydrated && canCreateWebGL2(), [hydrated]);
}
