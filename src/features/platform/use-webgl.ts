import { useMemo } from "react";

const canCreateWebGL2 = () => document.createElement("canvas").getContext("webgl2") !== null;

// Probes only once wanted, so no WebGL context exists before the scene is; wanted stays false while prerendering.
export function useWebGL(wanted: boolean): boolean {
  return useMemo(() => wanted && canCreateWebGL2(), [wanted]);
}
