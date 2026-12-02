import { useMemo } from "react";

// A device that would draw WebGL only in software counts as having none; the probe's context is released at once.
function canCreateWebGL2(): boolean {
  const context = document
    .createElement("canvas")
    .getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  context?.getExtension("WEBGL_lose_context")?.loseContext();
  return context !== null;
}

// Probes only once wanted, so no WebGL context exists before the scene is; wanted stays false while prerendering.
export function useWebGL(wanted: boolean): boolean {
  return useMemo(() => wanted && canCreateWebGL2(), [wanted]);
}
