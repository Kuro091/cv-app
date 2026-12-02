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
  | "fetching";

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
  | { type: "travel"; to: string; from: Point }
  | { type: "arrived" }
  | { type: "trick" }
  | { type: "trickDone" }
  | { type: "idleTimeout" }
  | { type: "pickUp" }
  | { type: "drop"; to: Spot | string; from: Point }
  | { type: "unseat"; from: Point }
  | { type: "landed" }
  | { type: "fetch" }
  | { type: "fetchDone" };

export function restingCorgi(spot: Spot): CorgiState {
  return { mode: "idle", spot, perch: null, from: null, tricks: 0, ticketEnd: "rolled" };
}

const isMoving = (mode: CorgiMode) =>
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
  travel: (state, { to, from }) =>
    state.mode === "serving"
      ? { ...state, mode: "travelling", ticketEnd: "torn", perch: to, from }
      : state,
  trick: (state) =>
    isMoving(state.mode)
      ? state
      : { ...state, mode: "trick", tricks: state.tricks + 1, ticketEnd: "rolled" },
  pickUp: (state) => ({ ...state, mode: "carried", ticketEnd: "rolled" }),
  drop: (state, { to, from }) => {
    if (state.mode === "travelling") return state;
    const place = typeof to === "string" ? { perch: to } : { spot: to, perch: null };
    return { ...state, ...place, mode: "landing", from, ticketEnd: "rolled" };
  },
  // Seated by a heading that has scrolled away, it comes back to its spot so it stays in reach.
  unseat: (state, { from }) =>
    isMoving(state.mode) ? state : { ...state, mode: "landing", perch: null, from },
  idleTimeout: (state) => moveFrom(state, { idle: "napping", watching: "napping" }),
  trickDone: (state) => moveFrom(state, { trick: "idle" }),
  arrived: (state) => moveFrom(state, { travelling: "idle" }),
  landed: (state) => moveFrom(state, { landing: "idle" }),
  fetchDone: (state) => moveFrom(state, { fetching: "idle" }),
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

type Box = { left: number; top: number; right: number; bottom: number };

// The window, the corgi's size and what it keeps clear of, all in window pixels.
export type Yard = {
  width: number;
  height: number;
  corgi: { width: number; height: number };
  // Navigation it never covers.
  always: Box[];
  // Content it keeps clear of wherever the window leaves a place for that.
  blocked: Box[];
  // The page's text column; kept clear only when the window leaves room beside it.
  column: Box | null;
};

// How far the corgi keeps from the window's edges and from what it must not cover.
export const EDGE = 8;
const sides: Side[] = ["left", "right"];

function hasRoomBeside(column: Box, { width, corgi }: Yard) {
  const needed = corgi.width + EDGE * 2;
  return column.left >= needed || width - column.right >= needed;
}

function sideX(side: Side, { width, corgi }: Yard) {
  return side === "left" ? EDGE : width - corgi.width - EDGE;
}

function heightRange({ height, corgi }: Yard) {
  return { top: EDGE, bottom: Math.max(EDGE, height - corgi.height - EDGE) };
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

// The y nearest the wanted one where the corgi, at this x, overlaps none of the kept-clear boxes.
function nearestClearY(x: number, wanted: number, keptClear: Box[], yard: Yard): number | null {
  const { top, bottom } = heightRange(yard);
  const { corgi } = yard;
  const shut = keptClear
    .filter((box) => box.left < x + corgi.width + EDGE && box.right > x - EDGE)
    .map((box) => ({ from: box.top - corgi.height - EDGE, to: box.bottom + EDGE }));
  const isClear = (y: number) => shut.every(({ from, to }) => y <= from || y >= to);
  const options = [clamp(wanted, top, bottom), ...shut.flatMap(({ from, to }) => [from, to])];
  const clear = options.filter((y) => y >= top && y <= bottom && isClear(y));
  if (clear.length === 0) return null;
  return clear.reduce((best, y) => (Math.abs(y - wanted) < Math.abs(best - wanted) ? y : best));
}

// With room beside the text column it keeps clear of the column; on a window without that room,
// such as a phone, every height covers text, so it parks at the bottom.
function settle(near: Point, yard: Yard): Point {
  const { column, always, blocked } = yard;
  const hasRoom = column !== null && hasRoomBeside(column, yard);
  const wanted = column && !hasRoom ? { x: near.x, y: yard.height } : near;
  const distance = (place: Point) => Math.hypot(place.x - wanted.x, place.y - wanted.y);
  const tiers = [hasRoom ? [...always, ...blocked, column] : [...always, ...blocked], always];

  for (const keptClear of tiers) {
    const places = sides.flatMap((side) => {
      const x = sideX(side, yard);
      const y = nearestClearY(x, wanted.y, keptClear, yard);
      return y === null ? [] : [{ x, y }];
    });
    if (places.length > 0) {
      return places.reduce((best, place) => (distance(place) < distance(best) ? place : best));
    }
  }
  // A window too small even for that still keeps the corgi inside it.
  const { top, bottom } = heightRange(yard);
  return { x: sideX("right", yard), y: clamp(wanted.y, top, bottom) };
}

// Whole pixels keep the drawing's lines crisp.
export function spotPoint(spot: Spot, yard: Yard): Point {
  const { top, bottom } = heightRange(yard);
  const y = Math.round(top + spot.along * (bottom - top));
  return settle({ x: sideX(spot.side, yard), y }, yard);
}

export function nearestSpot(point: Point, yard: Yard): Spot {
  const settled = settle(point, yard);
  const { top, bottom } = heightRange(yard);
  const side = settled.x === sideX("left", yard) ? "left" : "right";
  return { side, along: bottom > top ? (settled.y - top) / (bottom - top) : 0 };
}

const KEY_STEP = 40;
const LARGE_KEY_STEP = 160;

const keySides: Partial<Record<string, Side>> = { ArrowLeft: "left", ArrowRight: "right" };
const keyDirections: Partial<Record<string, number>> = { ArrowUp: -1, ArrowDown: 1 };

export function spotAfterKey(key: string, large: boolean, spot: Spot, yard: Yard): Spot | null {
  const side = keySides[key];
  if (side) return { ...spot, side };
  const direction = keyDirections[key];
  if (!direction) return null;
  const { top, bottom } = heightRange(yard);
  const step = (direction * (large ? LARGE_KEY_STEP : KEY_STEP)) / (bottom - top);
  return { ...spot, along: clamp(spot.along + step, 0, 1) };
}
