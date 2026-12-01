export type CorgiState = "idle" | "watching" | "petted" | "trick" | "napping" | "travelling";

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

type PointerMoved = Extract<
  CorgiEvent,
  { type: "pointerNear" | "pointerAway" | "hover" | "leave" }
>["type"];

// Pointer events never interrupt a trick or a journey; any of them wakes a napping corgi.
const pointerMoves: Record<PointerMoved, Partial<Record<CorgiState, CorgiState>>> = {
  pointerNear: { idle: "watching", napping: "watching" },
  pointerAway: { watching: "idle", napping: "watching" },
  hover: { idle: "petted", watching: "petted", napping: "watching" },
  leave: { petted: "idle", napping: "watching" },
};

export function corgiReducer(state: CorgiState, event: CorgiEvent): CorgiState {
  switch (event.type) {
    case "activate":
      return "trick";
    case "travel":
      return "travelling";
    case "trickDone":
      return state === "trick" ? "idle" : state;
    case "arrived":
      return state === "travelling" ? "idle" : state;
    case "idleTimeout":
      return state === "idle" || state === "watching" ? "napping" : state;
    default:
      return pointerMoves[event.type][state] ?? state;
  }
}
