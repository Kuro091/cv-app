import { vi } from "vite-plus/test";

let reducedMotion = false;
const preferenceListeners = new Set<() => void>();

// Motion reads the preference once per module and then follows change events.
export function preferReducedMotion(reduce: boolean) {
  reducedMotion = reduce;
  preferenceListeners.forEach((listener) => listener());
}

export function stubMotionPreference() {
  vi.stubGlobal("matchMedia", (query: string) => ({
    media: query,
    get matches() {
      return reducedMotion && query.includes("prefers-reduced-motion");
    },
    addEventListener: (_type: string, listener: () => void) => preferenceListeners.add(listener),
    removeEventListener: (_type: string, listener: () => void) =>
      preferenceListeners.delete(listener),
  }));
}
