import {
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  useEffect,
  useId,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import {
  AnimatePresence,
  MotionConfig,
  type MotionValue,
  animate,
  cancelFrame,
  clamp,
  frame,
  inView,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import { z } from "zod";
import type { LabelKey } from "@/content/schema";
import { site } from "@/content/site";
import { cn } from "@/lib/cn";
import { type CorgiPose, CorgiDrawing, type Look } from "./corgi-drawing";
import {
  type CorgiEvent,
  type CorgiMode,
  type CorgiState,
  EDGE,
  type Point,
  type Side,
  type Spot,
  type Yard,
  corgiReducer,
  nearestSpot,
  restingCorgi,
  spotAfterKey,
  spotPoint,
} from "./corgi-machine";
import { CorgiTicket } from "./corgi-ticket";

const NAP_AFTER_MS = 20_000;
const TRICK_MS = 1600;
const FETCH_MS = 1400;
const GLANCE_MS = 1800;
const NEAR_PX = 240;
const LOOK_RANGE_PX = 360;
const TROT_PX_PER_SECOND = 700;
// The seat counts as reached once it has held still this many frames, so a smooth scroll can finish first.
const STEADY_FRAMES = 6;
// The mouth sits 41 percent of the drawing's width below its top.
const MOUTH_DEPTH = 0.41;
const SPOT_KEY = "corgi-spot";

const land = { type: "spring", stiffness: 380, damping: 30 } as const;

// From md up this fits the column beside the text, where it parks.
const corgiSize = "pointer-events-auto w-20 md:w-24 lg:w-32";

// Seated it sits at the end of a heading's row; parked it rides a layer over the whole window.
const frames = {
  seated: {
    holder: "absolute right-0 bottom-0 z-30 print:hidden",
    corgi: `relative ${corgiSize}`,
  },
  parked: {
    holder: "pointer-events-none fixed inset-0 z-30 print:hidden",
    corgi: `absolute top-0 left-0 ${corgiSize}`,
  },
};

const tricks = ["bark", "sit", "spin"] as const satisfies readonly CorgiPose[];

type Trick = (typeof tricks)[number];

const trickLabels: Record<Trick, LabelKey> = {
  bark: "corgiBark",
  sit: "corgiSit",
  spin: "corgiSpin",
};

const poses: Record<Exclude<CorgiMode, "trick">, CorgiPose> = {
  idle: "stand",
  watching: "alert",
  petted: "petted",
  napping: "nap",
  eyeing: "alert",
  serving: "bark",
  carried: "carried",
  landing: "stand",
  travelling: "trot",
  fetching: "fetch",
};

// With reduced motion it goes straight to its seat instead of trotting there.
function poseFor(mode: CorgiMode, trick: Trick, still: boolean): CorgiPose {
  if (mode === "trick") return trick;
  if (still && mode === "travelling") return "stand";
  return poses[mode];
}

const moments: Partial<Record<CorgiMode, { ms: number; end: "trickDone" | "fetchDone" }>> = {
  trick: { ms: TRICK_MS, end: "trickDone" },
  fetching: { ms: FETCH_MS, end: "fetchDone" },
};

const inputEvents = ["pointermove", "pointerdown", "keydown", "scroll"] as const;

type Send = (event: CorgiEvent) => void;

const defaultSpot: Spot = { side: "right", along: 1 };

const spotSchema = z.object({ side: z.enum(["left", "right"]), along: z.number().min(0).max(1) });

// Storage can be missing or refuse access (private windows, blocked site data); the corgi then starts in its corner.
function readSpot(): Spot {
  try {
    const saved = localStorage.getItem(SPOT_KEY);
    if (!saved) return defaultSpot;
    const spot = spotSchema.safeParse(JSON.parse(saved));
    return spot.success ? spot.data : defaultSpot;
  } catch {
    return defaultSpot;
  }
}

function saveSpot(spot: Spot) {
  try {
    localStorage.setItem(SPOT_KEY, JSON.stringify(spot));
  } catch {
    // Without storage the spot lasts until the page is left.
  }
}

const noSubscription = () => () => {};

function useIsClient() {
  return useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );
}

function subscribeToPage(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.body, { childList: true, subtree: true });
  return () => observer.disconnect();
}

// Follows the page as routes swap it, so the corgi finds a new page's main column and seats.
function usePageElement(selector: string | null) {
  return useSyncExternalStore(
    subscribeToPage,
    () => (selector ? document.querySelector<HTMLElement>(selector) : null),
    () => null,
  );
}

const seatOf = (perch: string) => `[data-corgi-seat][data-corgi-perch="${perch}"]`;

function perchUnder({ x, y }: Point, corgi: HTMLElement) {
  const under = document.elementsFromPoint(x, y).find((element) => !corgi.contains(element));
  return under?.closest<HTMLElement>("[data-corgi-perch]")?.dataset.corgiPerch;
}

function textColumn(page: HTMLElement | null, height: number) {
  if (!page) return null;
  const box = page.getBoundingClientRect();
  const style = getComputedStyle(page);
  return {
    left: box.left + parseFloat(style.paddingLeft),
    right: box.right - parseFloat(style.paddingRight),
    top: 0,
    bottom: height,
  };
}

function boxesOf(selector: string) {
  return Array.from(document.querySelectorAll(selector), (element) =>
    element.getBoundingClientRect(),
  ).filter((box) => box.width > 0 && box.height > 0);
}

function measureYard(corgi: HTMLElement, page: HTMLElement | null): Yard {
  const { clientWidth: width, clientHeight: height } = document.documentElement;
  return {
    width,
    height,
    corgi: { width: corgi.offsetWidth, height: corgi.offsetHeight },
    always: boxesOf('[data-corgi-avoid="always"]'),
    blocked: boxesOf('[data-corgi-avoid="if-room"]'),
    column: textColumn(page, height),
  };
}

// Where the corgi should look, from -1 to 1 on each axis, and how far the point is from its head.
// A corgi facing right is drawn mirrored, so its horizontal look is mirrored too.
function gaze(point: Point, box: DOMRect, facing: Side) {
  const head = facing === "left" ? 0.2 : 0.8;
  const dx = point.x - (box.left + box.width * head);
  const dy = point.y - (box.top + box.height * 0.35);
  return {
    x: clamp(-1, 1, dx / LOOK_RANGE_PX) * (facing === "left" ? 1 : -1),
    y: clamp(-1, 1, dy / LOOK_RANGE_PX),
    distance: Math.hypot(dx, dy),
  };
}

// Puts the corgi at a point in the window, measured from the box that holds it.
function jumpTo(point: Point, holder: HTMLElement, x: MotionValue<number>, y: MotionValue<number>) {
  const origin = holder.getBoundingClientRect();
  x.jump(point.x - origin.left);
  y.jump(point.y - origin.top);
}

function drawnAt(element: HTMLElement): Point {
  const box = element.getBoundingClientRect();
  return { x: box.left, y: box.top };
}

function useNapWhenLeftAlone(mode: CorgiMode, send: Send) {
  useEffect(() => {
    if (mode !== "idle" && mode !== "watching") return;
    const nap = () => send({ type: "idleTimeout" });
    let timer = setTimeout(nap, NAP_AFTER_MS);
    const restart = () => {
      clearTimeout(timer);
      timer = setTimeout(nap, NAP_AFTER_MS);
    };

    for (const type of inputEvents) window.addEventListener(type, restart, { passive: true });
    return () => {
      clearTimeout(timer);
      for (const type of inputEvents) window.removeEventListener(type, restart);
    };
  }, [mode, send]);
}

type LookOptions = { facing: Side; still: boolean; napping: boolean };

function useLook(
  button: RefObject<HTMLButtonElement | null>,
  { facing, still, napping }: LookOptions,
  send: Send,
) {
  const lookX = useMotionValue(0);
  const lookY = useMotionValue(0);
  const look = {
    x: useSpring(lookX, { stiffness: 120, damping: 16 }),
    y: useSpring(lookY, { stiffness: 120, damping: 16 }),
  };

  function aim(target: Element) {
    const element = button.current;
    if (still || !element) return;
    const box = target.getBoundingClientRect();
    const center = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    const look = gaze(center, element.getBoundingClientRect(), facing);
    lookX.set(look.x);
    lookY.set(look.y);
  }

  // On arriving somewhere it first looks ahead and up, toward the page.
  useEffect(() => {
    if (still) return;
    lookX.set(-1);
    lookY.set(-1);
    const turnBack = setTimeout(() => {
      lookX.set(0);
      lookY.set(0);
    }, GLANCE_MS);
    return () => clearTimeout(turnBack);
  }, [still, lookX, lookY]);

  // Resubscribing on falling asleep lets the next pointer move report nearness again, which wakes it.
  useEffect(() => {
    const element = button.current;
    if (still || !element) return;
    let pointer = { x: 0, y: 0 };
    let wasNear: boolean | undefined;

    const measure = () => {
      const look = gaze(pointer, element.getBoundingClientRect(), facing);
      lookX.set(look.x);
      lookY.set(look.y);
      const isNear = look.distance < NEAR_PX;
      if (isNear === wasNear) return;
      wasNear = isNear;
      send({ type: isNear ? "pointerNear" : "pointerAway" });
    };
    const follow = (event: PointerEvent) => {
      pointer = { x: event.clientX, y: event.clientY };
      frame.read(measure);
    };

    window.addEventListener("pointermove", follow, { passive: true });
    return () => {
      window.removeEventListener("pointermove", follow);
      cancelFrame(measure);
    };
  }, [button, still, napping, facing, send, lookX, lookY]);

  return { look, aim };
}

// Any download link is the résumé; the corgi turns to it and fetches it, never holding the download up.
function useFetchDownloads(send: Send, aim: (target: Element) => void) {
  useEffect(() => {
    const downloadIn = (event: Event) =>
      event.target instanceof Element ? event.target.closest("a[download]") : null;
    const notice = (event: Event) => {
      const link = downloadIn(event);
      if (!link) return;
      send({ type: "eyeDownload" });
      aim(link);
    };
    const lose = (event: Event) => {
      if (downloadIn(event)) send({ type: "loseDownload" });
    };
    const fetch = (event: Event) => {
      if (downloadIn(event)) send({ type: "fetch" });
    };

    document.addEventListener("pointerover", notice);
    document.addEventListener("focus", notice, true);
    document.addEventListener("pointerout", lose);
    document.addEventListener("blur", lose, true);
    document.addEventListener("click", fetch);
    return () => {
      document.removeEventListener("pointerover", notice);
      document.removeEventListener("focus", notice, true);
      document.removeEventListener("pointerout", lose);
      document.removeEventListener("blur", lose, true);
      document.removeEventListener("click", fetch);
    };
  }, [send, aim]);
}

type PlacementOptions = {
  state: CorgiState;
  send: Send;
  seated: boolean;
  page: HTMLElement | null;
  still: boolean;
  holder: RefObject<HTMLDivElement | null>;
  corgi: RefObject<HTMLDivElement | null>;
};

// Keeps the corgi at its place, glides it there after a drop and trots it to a chosen seat.
function usePlacement({ state, send, seated, page, still, holder, corgi }: PlacementOptions) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const [trotHeading, setTrotHeading] = useState<Side | null>(null);
  const { mode, spot, from, perch } = state;
  const isParked = !seated && mode !== "carried" && mode !== "landing" && mode !== "travelling";
  // It faces into the page: left from a seat or the right side, right from the left side.
  const facing: Side = trotHeading ?? (seated || spot.side === "right" ? "left" : "right");

  useLayoutEffect(() => {
    const element = corgi.current;
    if (!isParked || !element) return;
    const park = () => {
      const point = spotPoint(spot, measureYard(element, page));
      x.jump(point.x);
      y.jump(point.y);
    };
    park();
    window.addEventListener("resize", park);
    return () => window.removeEventListener("resize", park);
  }, [corgi, isParked, spot, page, x, y]);

  useLayoutEffect(() => {
    const element = corgi.current;
    const holderElement = holder.current;
    if (mode !== "landing" || !from || !element || !holderElement) return;
    jumpTo(from, holderElement, x, y);
    // Seated, it rests where its seat puts it; parked, at its spot, clear of what it must not cover.
    const target = seated ? { x: 0, y: 0 } : spotPoint(spot, measureYard(element, page));
    if (still) {
      x.jump(target.x);
      y.jump(target.y);
      send({ type: "landed" });
      return;
    }
    let isCancelled = false;
    const glide = [animate(x, target.x, land), animate(y, target.y, land)];
    void Promise.all(glide).then(() => {
      if (!isCancelled) send({ type: "landed" });
    });
    return () => {
      isCancelled = true;
      for (const part of glide) part.stop();
    };
  }, [corgi, holder, mode, from, seated, spot, page, still, send, x, y]);

  useLayoutEffect(() => {
    const element = corgi.current;
    const holderElement = holder.current;
    if (mode !== "travelling" || !from || !perch || !element || !holderElement) return;
    jumpTo(from, holderElement, x, y);
    const origin = holderElement.getBoundingClientRect();
    let isCancelled = false;
    let trot: ReturnType<typeof animate>[] = [];
    let last = "";
    let steady = 0;

    const watchSeat = () => {
      const seat = document.querySelector(seatOf(perch));
      if (!seat) return;
      const box = seat.getBoundingClientRect();
      const target = {
        x: box.right - element.offsetWidth - origin.left,
        y: box.bottom - element.offsetHeight - origin.top,
      };
      const where = `${target.x},${target.y}`;
      steady = where === last ? steady + 1 : 0;
      last = where;
      if (steady < STEADY_FRAMES && !still) return;
      cancelFrame(watchSeat);
      if (still) {
        send({ type: "arrived" });
        return;
      }
      const distance = Math.hypot(target.x - x.get(), target.y - y.get());
      const timing = {
        duration: clamp(0.45, 1.6, distance / TROT_PX_PER_SECOND),
        ease: "easeInOut",
      } as const;
      setTrotHeading(target.x > x.get() ? "right" : "left");
      trot = [animate(x, target.x, timing), animate(y, target.y, timing)];
      void Promise.all(trot).then(() => {
        if (!isCancelled) send({ type: "arrived" });
      });
    };

    frame.read(watchSeat, true);
    return () => {
      isCancelled = true;
      cancelFrame(watchSeat);
      for (const part of trot) part.stop();
    };
  }, [corgi, holder, mode, from, perch, still, send, x, y]);

  return { x, y, facing };
}

function useComeBackOutOfSight(
  seated: boolean,
  corgi: RefObject<HTMLDivElement | null>,
  send: Send,
) {
  useEffect(() => {
    const element = corgi.current;
    if (!seated || !element) return;
    return inView(element, () => () => send({ type: "unseat", from: drawnAt(element) }));
  }, [seated, corgi, send]);
}

function usePutAwayOnPressElsewhere(
  mode: CorgiMode,
  corgi: RefObject<HTMLDivElement | null>,
  send: Send,
) {
  useEffect(() => {
    if (mode !== "serving") return;
    const putAway = (event: PointerEvent) => {
      if (event.target instanceof Node && corgi.current?.contains(event.target)) return;
      send({ type: "close" });
    };
    document.addEventListener("pointerdown", putAway);
    return () => document.removeEventListener("pointerdown", putAway);
  }, [corgi, mode, send]);
}

// How far the corgi can be carried, in its own offsets, before it would leave the window.
function windowReach(element: HTMLElement, holder: HTMLElement) {
  const origin = holder.getBoundingClientRect();
  const { clientWidth, clientHeight } = document.documentElement;
  return {
    x: { min: EDGE - origin.left, max: clientWidth - element.offsetWidth - EDGE - origin.left },
    y: { min: EDGE - origin.top, max: clientHeight - element.offsetHeight - EDGE - origin.top },
  };
}

// Drag hands the pointer's position to this point, and the corgi follows it only as far as the window's edge.
function followInWindow(
  x: MotionValue<number>,
  y: MotionValue<number>,
  reach: ReturnType<typeof windowReach>,
) {
  const point = {
    x: x.get(),
    y: y.get(),
    move() {
      x.set(clamp(reach.x.min, reach.x.max, point.x));
      y.set(clamp(reach.y.min, reach.y.max, point.y));
    },
    release: () => Promise.resolve(),
  };
  return point;
}

// Let go over a section it sits by that heading; anywhere else it settles at the nearest clear spot.
function dropAt(pointer: Point, element: HTMLElement, page: HTMLElement | null): CorgiEvent {
  const from = drawnAt(element);
  const seat = perchUnder({ x: pointer.x - scrollX, y: pointer.y - scrollY }, element);
  return { type: "drop", to: seat ?? nearestSpot(from, measureYard(element, page)), from };
}

// The paper comes out toward the roomier half of the window, never longer than that room.
function ticketRoom(button: DOMRect) {
  const mouth = button.top + button.width * MOUTH_DEPTH;
  const below = document.documentElement.clientHeight - mouth;
  return { opensUp: mouth > below, room: Math.max(mouth, below) - EDGE };
}

type Refs = {
  holder: RefObject<HTMLDivElement | null>;
  corgi: RefObject<HTMLDivElement | null>;
  button: RefObject<HTMLButtonElement | null>;
};

// Refs are set before any gesture or key press can reach the handlers that read them.
function mounted({ holder, corgi, button }: Refs) {
  if (!holder.current || !corgi.current || !button.current) {
    throw new Error("The corgi is handled only while it is on the page");
  }
  return { holder: holder.current, corgi: corgi.current, button: button.current };
}

type ControlOptions = {
  state: CorgiState;
  send: Send;
  seated: boolean;
  page: HTMLElement | null;
  refs: Refs;
  x: MotionValue<number>;
  y: MotionValue<number>;
};

function useControls({ state, send, seated, page, refs, x, y }: ControlOptions) {
  const [ticket, setTicket] = useState({ opensUp: false, room: 0 });
  const { mode, spot } = state;

  function moveByKey(event: ReactKeyboardEvent) {
    const { corgi } = mounted(refs);
    const yard = measureYard(corgi, page);
    const from = drawnAt(corgi);
    const current = seated ? nearestSpot(from, yard) : spot;
    const next = spotAfterKey(event.key, event.shiftKey, current, yard);
    if (!next) return;
    event.preventDefault();
    send({ type: "drop", to: next, from });
  }

  function putAwayOnEscape(event: ReactKeyboardEvent) {
    if (event.key !== "Escape" || mode !== "serving") return;
    send({ type: "close" });
    mounted(refs).button.focus();
  }

  function press() {
    if (mode !== "serving") setTicket(ticketRoom(mounted(refs).button.getBoundingClientRect()));
    send({ type: "press" });
  }

  function choose(section: string | null) {
    if (!section) return send({ type: "tear" });
    send({ type: "travel", to: section, from: drawnAt(mounted(refs).corgi) });
  }

  function doTrick() {
    send({ type: "trick" });
    mounted(refs).button.focus();
  }

  function pet(event: ReactPointerEvent) {
    if (event.pointerType === "touch") return;
    send({ type: event.type === "pointerenter" ? "hover" : "leave" });
  }

  function keepInWindow() {
    const parts = mounted(refs);
    return followInWindow(x, y, windowReach(parts.corgi, parts.holder));
  }

  function drop(pointer: Point) {
    send(dropAt(pointer, mounted(refs).corgi, page));
  }

  return { ticket, moveByKey, putAwayOnEscape, press, choose, doTrick, pet, keepInWindow, drop };
}

type ButtonProps = {
  ref: RefObject<HTMLButtonElement | null>;
  mode: CorgiMode;
  pose: CorgiPose;
  look: Look;
  facing: Side;
  hintId: string;
  ticketId: string;
  controls: ReturnType<typeof useControls>;
};

function CorgiButton({ ref, mode, pose, look, facing, hintId, ticketId, controls }: ButtonProps) {
  return (
    <button
      ref={ref}
      type="button"
      data-state={mode}
      aria-label={site.labels.corgiName}
      aria-describedby={hintId}
      aria-expanded={mode === "serving"}
      aria-controls={ticketId}
      onClick={controls.press}
      onKeyDown={controls.moveByKey}
      onPointerEnter={controls.pet}
      onPointerLeave={controls.pet}
      className="group relative z-10 block w-full cursor-grab rounded-md data-[state=carried]:cursor-grabbing"
    >
      <span
        className={cn(
          "block transition-[filter] duration-(--motion-quick) group-data-[state=carried]:drop-shadow-[0_14px_10px_rgb(0_0_0/0.55)]",
          facing === "right" && "-scale-x-100",
        )}
      >
        <CorgiDrawing pose={pose} look={look} />
      </span>
      <span className="mx-auto -mt-1 block w-fit rounded-sm bg-flap px-2 py-1 font-sign text-sm leading-none tracking-[0.16em] text-ink uppercase shadow-flap md:hidden">
        {site.labels.corgiMenu}
      </span>
    </button>
  );
}

// Each trick is announced in a fresh node so a repeat is read again; a bark also shows a bubble.
function TrickNews({ trick, count, facing }: { trick?: Trick; count: number; facing: Side }) {
  return (
    <>
      <output className="sr-only">
        {trick ? <span key={count}>{site.labels[trickLabels[trick]]}</span> : null}
      </output>
      {trick === "bark" ? (
        <motion.span
          aria-hidden="true"
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 420, damping: 20 }}
          className={cn(
            "absolute bottom-full block rounded-md bg-ink px-3 py-1 font-sign text-lg tracking-[0.08em] whitespace-nowrap text-board uppercase after:absolute after:top-full after:border-x-[6px] after:border-t-[8px] after:border-x-transparent after:border-t-ink",
            facing === "left"
              ? "left-0 origin-bottom-left after:left-4"
              : "right-0 origin-bottom-right after:right-4",
          )}
        >
          {site.labels.corgiBark}
        </motion.span>
      ) : null}
    </>
  );
}

type BodyProps = {
  state: CorgiState;
  send: Send;
  seated: boolean;
  page: HTMLElement | null;
};

function CorgiBody({ state, send, seated, page }: BodyProps) {
  const still = useReducedMotion() === true;
  const holder = useRef<HTMLDivElement>(null);
  const corgi = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const refs = { holder, corgi, button };
  const ticketId = useId();
  const hintId = useId();
  const { mode } = state;
  const { x, y, facing } = usePlacement({ state, send, seated, page, still, holder, corgi });
  const { look, aim } = useLook(button, { facing, still, napping: mode === "napping" }, send);
  const controls = useControls({ state, send, seated, page, refs, x, y });
  const frame = seated ? frames.seated : frames.parked;
  const latestTrick = tricks[(state.tricks - 1) % tricks.length];

  useFetchDownloads(send, aim);
  usePutAwayOnPressElsewhere(mode, corgi, send);
  useComeBackOutOfSight(seated, corgi, send);

  return (
    <div ref={holder} className={frame.holder}>
      <MotionConfig reducedMotion="user">
        <motion.div
          ref={corgi}
          drag
          dragMomentum={false}
          dragConstraints={controls.keepInWindow}
          onDragStart={() => send({ type: "pickUp" })}
          onDragEnd={(_, info) => controls.drop(info.point)}
          onKeyDown={controls.putAwayOnEscape}
          style={{ x, y }}
          className={frame.corgi}
        >
          <CorgiButton
            ref={button}
            mode={mode}
            pose={poseFor(mode, latestTrick, still)}
            look={look}
            facing={facing}
            hintId={hintId}
            ticketId={ticketId}
            controls={controls}
          />
          <AnimatePresence custom={state.ticketEnd}>
            {mode === "serving" ? (
              <CorgiTicket
                id={ticketId}
                facing={facing}
                opensUp={controls.ticket.opensUp}
                room={controls.ticket.room}
                onChoose={controls.choose}
                onTrick={controls.doTrick}
              />
            ) : null}
          </AnimatePresence>
          <span id={hintId} hidden>
            {site.labels.corgiHint}
          </span>
          <TrickNews
            trick={mode === "trick" ? latestTrick : undefined}
            count={state.tricks}
            facing={facing}
          />
        </motion.div>
      </MotionConfig>
    </div>
  );
}

// One corgi for the whole site: parked at a spot in the window, or sitting by a section heading.
export function Corgi() {
  const isClient = useIsClient();
  const [state, send] = useReducer(corgiReducer, undefined, () => restingCorgi(readSpot()));
  const page = usePageElement("main");
  const seat = usePageElement(
    state.perch !== null && state.mode !== "travelling" ? seatOf(state.perch) : null,
  );
  const { mode, spot } = state;

  useNapWhenLeftAlone(mode, send);

  useEffect(() => {
    const moment = moments[mode];
    if (!moment) return;
    const done = setTimeout(() => send({ type: moment.end }), moment.ms);
    return () => clearTimeout(done);
  }, [mode, state.tricks]);

  useEffect(() => saveSpot(spot), [spot]);

  if (!isClient) return null;
  const body = <CorgiBody state={state} send={send} seated={seat !== null} page={page} />;
  return seat ? createPortal(body, seat) : body;
}
