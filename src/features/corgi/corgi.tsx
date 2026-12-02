import {
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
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
import type { LabelKey } from "@/content/schema";
import { site } from "@/content/site";
import { cn } from "@/lib/cn";
import { type CorgiPose, CorgiDrawing, type Look } from "./corgi-drawing";
import {
  type CorgiEvent,
  type CorgiMode,
  type CorgiState,
  corgiReducer,
  isAway,
  restingCorgi,
} from "./corgi-machine";
import { CorgiTicket } from "./corgi-ticket";
import { type Point, homePoint, measureYard, ticketRoom, windowReach } from "./corgi-yard";

const NAP_AFTER_MS = 20_000;
const TRICK_MS = 1600;
const FETCH_MS = 1400;
const WAVE_MS = 1800;
const GLANCE_MS = 1800;
const NEAR_PX = 240;
const LOOK_RANGE_PX = 360;
const TROT_PX_PER_SECOND = 700;
// Long enough for the lifted pose to settle back onto its feet.
const LAND_MS = 400;
const LOOK_AROUND_MS = 1200;

type Side = "left" | "right";

const tricks = ["bark", "sit", "spin"] as const satisfies readonly CorgiPose[];

type Trick = (typeof tricks)[number];

const latestTrick = (count: number): Trick => tricks[(count - 1) % tricks.length];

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
  looking: "alert",
  travelling: "trot",
  fetching: "fetch",
  waving: "wave",
};

const poseFor = (mode: CorgiMode, trick: Trick): CorgiPose =>
  mode === "trick" ? trick : poses[mode];

const moments: Partial<
  Record<CorgiMode, { ms: number; end: "trickDone" | "fetchDone" | "waveDone" | "landed" }>
> = {
  trick: { ms: TRICK_MS, end: "trickDone" },
  fetching: { ms: FETCH_MS, end: "fetchDone" },
  waving: { ms: WAVE_MS, end: "waveDone" },
  landing: { ms: LAND_MS, end: "landed" },
};

const inputEvents = ["pointermove", "pointerdown", "keydown", "scroll"] as const;

type Send = (event: CorgiEvent) => void;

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

// Follows the page as routes swap it.
function usePageElement(selector: string) {
  return useSyncExternalStore(
    subscribeToPage,
    () => document.querySelector<HTMLElement>(selector),
    () => null,
  );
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

type LookOptions = { mode: CorgiMode; facing: Side; still: boolean };

function useLook(
  button: RefObject<HTMLButtonElement | null>,
  { mode, facing, still }: LookOptions,
  send: Send,
) {
  const napping = mode === "napping";
  const lookingAround = mode === "looking";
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

  // Fresh on the page, it first looks ahead and up toward the content.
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

  // Set down, it glances one way and then the other before heading home; reduced motion skips this.
  useEffect(() => {
    if (!lookingAround) return;
    const timing = { duration: LOOK_AROUND_MS / 1000 };
    let isCancelled = false;
    const sweep = [
      animate(lookX, [0, -1, 1, 0], timing),
      animate(lookY, [0, -0.6, -0.6, 0], timing),
    ];
    void Promise.all(sweep).then(() => {
      if (!isCancelled) send({ type: "lookDone" });
    });
    return () => {
      isCancelled = true;
      for (const part of sweep) part.stop();
    };
  }, [lookingAround, send, lookX, lookY]);

  // Resubscribing on falling asleep lets the next pointer move report nearness again, which wakes it.
  // While it looks around, the pointer does not steer its eyes.
  useEffect(() => {
    const element = button.current;
    if (still || lookingAround || !element) return;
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
  }, [button, still, lookingAround, napping, facing, send, lookX, lookY]);

  return { look, aim };
}

// Any download link is the résumé; the corgi turns to it and fetches it, never holding the download up.
function useFetchDownloads(send: Send, aim: (target: Element) => void) {
  const eye = useEffectEvent((link: Element) => {
    send({ type: "eyeDownload" });
    aim(link);
  });

  useEffect(() => {
    const downloadIn = (event: Event) =>
      event.target instanceof Element ? event.target.closest("a[download]") : null;
    const notice = (event: Event) => {
      const link = downloadIn(event);
      if (link) eye(link);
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
  }, [send]);
}

type PlacementOptions = {
  mode: CorgiMode;
  send: Send;
  corgi: RefObject<HTMLDivElement | null>;
};

// Keeps the corgi at home, and trots it back there after a drop.
function usePlacement({ mode, send, corgi }: PlacementOptions) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  // A new page can bring or take away the navigation home keeps clear of.
  const page = usePageElement("main");
  const isHome = !isAway(mode);
  const isTravelling = mode === "travelling";

  useLayoutEffect(() => {
    const element = corgi.current;
    if (!isHome || !element) return;
    const goHome = () => {
      const point = homePoint(measureYard(element));
      x.jump(point.x);
      y.jump(point.y);
    };
    goHome();
    window.addEventListener("resize", goHome);
    return () => window.removeEventListener("resize", goHome);
  }, [corgi, isHome, page, x, y]);

  useEffect(() => {
    const element = corgi.current;
    if (!isTravelling || !element) return;
    const target = homePoint(measureYard(element));
    const distance = Math.hypot(target.x - x.get(), target.y - y.get());
    const timing = {
      duration: clamp(0.45, 1.6, distance / TROT_PX_PER_SECOND),
      ease: "easeInOut",
    } as const;
    let isCancelled = false;
    const trot = [animate(x, target.x, timing), animate(y, target.y, timing)];
    void Promise.all(trot).then(() => {
      if (!isCancelled) send({ type: "arrived" });
    });
    return () => {
      isCancelled = true;
      for (const part of trot) part.stop();
    };
  }, [corgi, isTravelling, send, x, y]);

  return { x, y };
}

// The page's closing board waves the visitor off each time it comes into view.
function useWaveOff(send: Send) {
  const board = usePageElement("[data-corgi-wave]");
  useEffect(() => {
    if (!board) return;
    return inView(board, () => send({ type: "wave" }), { amount: 0.5 });
  }, [board, send]);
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
  mode: CorgiMode;
  send: Send;
  still: boolean;
  refs: Refs;
  x: MotionValue<number>;
  y: MotionValue<number>;
};

function useControls({ mode, send, still, refs, x, y }: ControlOptions) {
  const [ticket, setTicket] = useState({ opensUp: false, room: 0 });

  function putAwayOnEscape(event: ReactKeyboardEvent) {
    if (event.key !== "Escape" || mode !== "serving") return;
    send({ type: "close" });
    mounted(refs).button.focus();
  }

  function press() {
    if (mode !== "serving") {
      const { button, corgi } = mounted(refs);
      setTicket(ticketRoom(button.getBoundingClientRect(), measureYard(corgi)));
    }
    send({ type: "press" });
  }

  function choose() {
    send({ type: "tear" });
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

  function pickUp() {
    send({ type: "pickUp" });
  }

  function drop() {
    send({ type: "drop", still });
  }

  return { ticket, putAwayOnEscape, press, choose, doTrick, pet, keepInWindow, pickUp, drop };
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
function TrickNews({ mode, count }: { mode: CorgiMode; count: number }) {
  const trick = mode === "trick" ? latestTrick(count) : undefined;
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
          className="absolute bottom-full left-0 block origin-bottom-left rounded-md bg-ink px-3 py-1 font-sign text-lg tracking-[0.08em] whitespace-nowrap text-board uppercase after:absolute after:top-full after:left-4 after:border-x-[6px] after:border-t-[8px] after:border-x-transparent after:border-t-ink"
        >
          {site.labels.corgiBark}
        </motion.span>
      ) : null}
    </>
  );
}

type BodyProps = { state: CorgiState; send: Send };

function CorgiBody({ state, send }: BodyProps) {
  const still = useReducedMotion() === true;
  const holder = useRef<HTMLDivElement>(null);
  const corgi = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const refs = { holder, corgi, button };
  const ticketId = useId();
  const hintId = useId();
  const { mode } = state;
  // Home is the right-hand corner, so it trots back facing right and otherwise faces into the page.
  const facing: Side = mode === "travelling" ? "right" : "left";
  const { x, y } = usePlacement({ mode, send, corgi });
  const { look, aim } = useLook(button, { mode, facing, still }, send);
  const controls = useControls({ mode, send, still, refs, x, y });

  useFetchDownloads(send, aim);
  usePutAwayOnPressElsewhere(mode, corgi, send);

  return (
    <div ref={holder} className="pointer-events-none fixed inset-0 z-30 print:hidden">
      <MotionConfig reducedMotion="user">
        <motion.div
          ref={corgi}
          drag
          dragMomentum={false}
          dragConstraints={controls.keepInWindow}
          onDragStart={controls.pickUp}
          onDragEnd={controls.drop}
          onKeyDown={controls.putAwayOnEscape}
          style={{ x, y }}
          className="pointer-events-auto absolute top-0 left-0 w-corgi"
        >
          <CorgiButton
            ref={button}
            mode={mode}
            pose={poseFor(mode, latestTrick(state.tricks))}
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
                {...controls.ticket}
                onChoose={controls.choose}
                onTrick={controls.doTrick}
              />
            ) : null}
          </AnimatePresence>
          <span id={hintId} hidden>
            {site.labels.corgiHint}
          </span>
          <TrickNews mode={mode} count={state.tricks} />
        </motion.div>
      </MotionConfig>
    </div>
  );
}

// One corgi for the whole site, at home in the window's bottom-right corner.
export function Corgi() {
  const isClient = useIsClient();
  const [state, send] = useReducer(corgiReducer, restingCorgi);
  const { mode } = state;

  useNapWhenLeftAlone(mode, send);
  useWaveOff(send);

  useEffect(() => {
    const moment = moments[mode];
    if (!moment) return;
    const done = setTimeout(() => send({ type: moment.end }), moment.ms);
    return () => clearTimeout(done);
  }, [mode, state.tricks]);

  if (!isClient) return null;
  return <CorgiBody state={state} send={send} />;
}
