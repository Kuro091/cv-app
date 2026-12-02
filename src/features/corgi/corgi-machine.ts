export type CorgiMode =
  | "idle"
  | "watching"
  | "petted"
  | "trick"
  | "napping"
  | "eyeing"
  | "serving"
  | "carried"
  | "landing"
  | "looking"
  | "travelling"
  | "fetching"
  | "waving";

export type CorgiState = {
  mode: CorgiMode;
  tricks: number;
  ticketEnd: "rolled" | "torn";
};

export type CorgiEvent =
  | { type: "pointerNear" }
  | { type: "pointerAway" }
  | { type: "hover" }
  | { type: "leave" }
  | { type: "eyeDownload" }
  | { type: "loseDownload" }
  | { type: "press" }
  | { type: "close" }
  | { type: "tear" }
  | { type: "trick" }
  | { type: "trickDone" }
  | { type: "idleTimeout" }
  | { type: "pickUp" }
  | { type: "drop"; still: boolean }
  | { type: "landed" }
  | { type: "lookDone" }
  | { type: "arrived" }
  | { type: "fetch" }
  | { type: "fetchDone" }
  | { type: "wave" }
  | { type: "waveDone" };

export const restingCorgi: CorgiState = { mode: "idle", tricks: 0, ticketEnd: "rolled" };

// Carried or on its way back from a drop; in every other mode it rests at home.
export const isAway = (mode: CorgiMode) =>
  mode === "carried" || mode === "landing" || mode === "looking" || mode === "travelling";

function closeTicket(state: CorgiState, ticketEnd: CorgiState["ticketEnd"]): CorgiState {
  return state.mode === "serving" ? { ...state, mode: "idle", ticketEnd } : state;
}

// Moves from the listed modes only; any other mode ignores the event.
function moveFrom(state: CorgiState, moves: Partial<Record<CorgiMode, CorgiMode>>): CorgiState {
  const next = moves[state.mode];
  return next ? { ...state, mode: next } : state;
}

type EventOf<Type extends CorgiEvent["type"]> = Extract<CorgiEvent, { type: Type }>;

type Handlers = {
  [Type in CorgiEvent["type"]]: (state: CorgiState, event: EventOf<Type>) => CorgiState;
};

// Only a corgi at rest notices the pointer or a download; any of them wakes a napping one.
// While it eyes a download, the pointer coming and going does not distract it.
const handlers: Handlers = {
  pointerNear: (state) => moveFrom(state, { idle: "watching", napping: "watching" }),
  pointerAway: (state) => moveFrom(state, { watching: "idle", napping: "watching" }),
  hover: (state) => moveFrom(state, { idle: "petted", watching: "petted", napping: "watching" }),
  leave: (state) => moveFrom(state, { petted: "idle", napping: "watching" }),
  eyeDownload: (state) =>
    moveFrom(state, { idle: "eyeing", watching: "eyeing", petted: "eyeing", napping: "eyeing" }),
  loseDownload: (state) => moveFrom(state, { eyeing: "idle" }),
  fetch: (state) =>
    moveFrom(state, {
      idle: "fetching",
      watching: "fetching",
      petted: "fetching",
      napping: "fetching",
      eyeing: "fetching",
    }),
  press: (state) => {
    if (state.mode === "serving") return closeTicket(state, "rolled");
    return isAway(state.mode) ? state : { ...state, mode: "serving" };
  },
  close: (state) => closeTicket(state, "rolled"),
  tear: (state) => closeTicket(state, "torn"),
  trick: (state) =>
    isAway(state.mode)
      ? state
      : { ...state, mode: "trick", tricks: state.tricks + 1, ticketEnd: "rolled" },
  pickUp: (state) => ({ ...state, mode: "carried", ticketEnd: "rolled" }),
  // With reduced motion it skips the walk back and is simply home again.
  drop: (state, { still }) => moveFrom(state, { carried: still ? "idle" : "landing" }),
  landed: (state) => moveFrom(state, { landing: "looking" }),
  lookDone: (state) => moveFrom(state, { looking: "travelling" }),
  arrived: (state) => moveFrom(state, { travelling: "idle" }),
  idleTimeout: (state) => moveFrom(state, { idle: "napping", watching: "napping" }),
  trickDone: (state) => moveFrom(state, { trick: "idle" }),
  fetchDone: (state) => moveFrom(state, { fetching: "idle" }),
  wave: (state) =>
    moveFrom(state, { idle: "waving", watching: "waving", petted: "waving", napping: "waving" }),
  waveDone: (state) => moveFrom(state, { waving: "idle" }),
};

function handle<Type extends CorgiEvent["type"]>(
  state: CorgiState,
  event: EventOf<Type> & { type: Type },
): CorgiState {
  const handler: Handlers[Type] = handlers[event.type];
  return handler(state, event);
}

export function corgiReducer(state: CorgiState, event: CorgiEvent): CorgiState {
  return handle(state, event);
}
