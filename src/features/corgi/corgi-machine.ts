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
  | "travelling"
  | "fetching"
  | "waving";

export type Point = { x: number; y: number };

export type Side = "left" | "right";

// Parked on one side of the window, a share of the way down the height it can use.
export type Spot = { side: Side; along: number };

export type CorgiState = {
  mode: CorgiMode;
  spot: Spot;
  // The section heading it sits by; while that heading is not on the page it waits at its spot.
  perch: string | null;
  // Where it was drawn, in the window, when it set off landing or travelling.
  from: Point | null;
  tricks: number;
  ticketEnd: "rolled" | "torn";
  // The latest move was made from the keyboard, so focus follows the corgi to where it lands, once.
  byKeyboard: boolean;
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
  | { type: "travel"; to: string; from: Point; byKeyboard: boolean }
  | { type: "arrived" }
  | { type: "seatMissing" }
  | { type: "trick" }
  | { type: "trickDone" }
  | { type: "idleTimeout" }
  | { type: "pickUp" }
  | { type: "drop"; to: Spot | string; from: Point; byKeyboard: boolean }
  | { type: "unseat"; from: Point }
  | { type: "landed" }
  | { type: "focusKept" }
  | { type: "fetch" }
  | { type: "fetchDone" }
  | { type: "wave" }
  | { type: "waveDone" };

export function restingCorgi(spot: Spot): CorgiState {
  return {
    mode: "idle",
    spot,
    perch: null,
    from: null,
    tricks: 0,
    ticketEnd: "rolled",
    byKeyboard: false,
  };
}

export const isMoving = (mode: CorgiMode) =>
  mode === "carried" || mode === "landing" || mode === "travelling";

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
    return isMoving(state.mode) ? state : { ...state, mode: "serving" };
  },
  close: (state) => closeTicket(state, "rolled"),
  tear: (state) => closeTicket(state, "torn"),
  travel: (state, { to, from, byKeyboard }) =>
    state.mode === "serving"
      ? { ...state, mode: "travelling", ticketEnd: "torn", perch: to, from, byKeyboard }
      : state,
  trick: (state) =>
    isMoving(state.mode)
      ? state
      : { ...state, mode: "trick", tricks: state.tricks + 1, ticketEnd: "rolled" },
  pickUp: (state) => ({ ...state, mode: "carried", ticketEnd: "rolled", byKeyboard: false }),
  drop: (state, { to, from, byKeyboard }) => {
    if (state.mode === "travelling") return state;
    const place = typeof to === "string" ? { perch: to } : { spot: to, perch: null };
    return { ...state, ...place, mode: "landing", from, byKeyboard, ticketEnd: "rolled" };
  },
  // Seated in a section the reader has scrolled past, it comes back to its spot so it stays in reach.
  unseat: (state, { from }) =>
    isMoving(state.mode)
      ? state
      : { ...state, mode: "landing", perch: null, from, byKeyboard: false },
  idleTimeout: (state) => moveFrom(state, { idle: "napping", watching: "napping" }),
  trickDone: (state) => moveFrom(state, { trick: "idle" }),
  arrived: (state) => moveFrom(state, { travelling: "idle" }),
  // A seat given up on is forgotten, so a later page that has it does not seat the corgi unasked.
  seatMissing: (state) =>
    state.mode === "travelling" ? { ...state, mode: "idle", perch: null } : state,
  landed: (state) => moveFrom(state, { landing: "idle" }),
  focusKept: (state) => ({ ...state, byKeyboard: false }),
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
