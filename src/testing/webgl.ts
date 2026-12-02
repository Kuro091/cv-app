import { vi } from "vite-plus/test";

// Without WebGL a platform keeps the architecture drawing.
export const stubNoWebGL = () =>
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
