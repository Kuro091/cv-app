import { homeSections } from "@/features/navigation/sections";

export type CorgiMode = "idle" | "watching" | "petted" | "trick" | "napping" | "travelling";

export type CorgiState = {
  mode: CorgiMode;
  section: string;
  heading: "up" | "down";
  tricks: number;
};

export type CorgiEvent =
  | { type: "pointerNear" }
  | { type: "pointerAway" }
  | { type: "hover" }
  | { type: "leave" }
  | { type: "activate" }
  | { type: "idleTimeout" }
  | { type: "travel"; to: string }
  | { type: "arrived" }
  | { type: "trickDone" };

export const restingCorgi: CorgiState = {
  mode: "idle",
  section: homeSections[0].id,
  heading: "down",
  tricks: 0,
};

type PointerMoved = Extract<
  CorgiEvent,
  { type: "pointerNear" | "pointerAway" | "hover" | "leave" }
>["type"];

// Pointer events never interrupt a trick or a journey; any of them wakes a napping corgi.
const pointerMoves: Record<PointerMoved, Partial<Record<CorgiMode, CorgiMode>>> = {
  pointerNear: { idle: "watching", napping: "watching" },
  pointerAway: { watching: "idle", napping: "watching" },
  hover: { idle: "petted", watching: "petted", napping: "watching" },
  leave: { petted: "idle", napping: "watching" },
};

function pageOrder(sectionId: string) {
  return homeSections.findIndex((section) => section.id === sectionId);
}

export function corgiReducer(state: CorgiState, event: CorgiEvent): CorgiState {
  switch (event.type) {
    case "activate":
      return { ...state, mode: "trick", tricks: state.tricks + 1 };
    case "travel":
      return {
        ...state,
        mode: "travelling",
        section: event.to,
        heading: pageOrder(event.to) < pageOrder(state.section) ? "up" : "down",
      };
    case "trickDone":
      return state.mode === "trick" ? { ...state, mode: "idle" } : state;
    case "arrived":
      return state.mode === "travelling" ? { ...state, mode: "idle" } : state;
    case "idleTimeout":
      return state.mode === "idle" || state.mode === "watching"
        ? { ...state, mode: "napping" }
        : state;
    default: {
      const next = pointerMoves[event.type][state.mode];
      return next ? { ...state, mode: next } : state;
    }
  }
}
