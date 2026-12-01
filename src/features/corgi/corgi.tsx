import {
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject,
  createContext,
  use,
  useEffect,
  useId,
  useReducer,
  useRef,
} from "react";
import {
  MotionConfig,
  type Transition,
  cancelFrame,
  clamp,
  frame,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import type { LabelKey } from "@/content/schema";
import { site } from "@/content/site";
import { cn } from "@/lib/cn";
import { type CorgiPose, CorgiDrawing } from "./corgi-drawing";
import {
  type CorgiEvent,
  type CorgiMode,
  type CorgiState,
  corgiReducer,
  restingCorgi,
} from "./corgi-machine";

const NAP_AFTER_MS = 20_000;
const TRICK_MS = 1600;
const WATCH_STATEMENT_MS = 1800;
const TROT_SECONDS = 2.4;
const NEAR_PX = 240;
const LOOK_RANGE_PX = 360;

const tricks = ["bark", "sit", "spin"] as const satisfies readonly CorgiPose[];

const trickLabels: Record<(typeof tricks)[number], LabelKey> = {
  bark: "corgiBark",
  sit: "corgiSit",
  spin: "corgiSpin",
};

const restingPoses: Record<Exclude<CorgiMode, "trick">, CorgiPose> = {
  idle: "stand",
  watching: "alert",
  petted: "petted",
  napping: "nap",
  travelling: "trot",
};

const corgiWidth = "w-20 md:w-32 lg:w-36";

const inputEvents = ["pointermove", "pointerdown", "keydown", "scroll"] as const;

type Send = (event: CorgiEvent) => void;

type Companion = { state: CorgiState; send: Send; travel: (sectionId: string) => void };

const CorgiContext = createContext<Companion | null>(null);

function useCompanion() {
  const companion = use(CorgiContext);
  if (!companion) throw new Error("The corgi needs a CorgiProvider around it.");
  return companion;
}

export function useCorgiCompanion(): Companion {
  const still = useReducedMotion() === true;
  const [state, send] = useReducer(corgiReducer, restingCorgi);

  function travel(sectionId: string) {
    send({ type: "travel", to: sectionId });
    if (still) send({ type: "arrived" });
  }

  return { state, send, travel };
}

function useLook(
  button: RefObject<HTMLButtonElement | null>,
  { still, napping, watchStatement }: { still: boolean; napping: boolean; watchStatement: boolean },
  send: Send,
) {
  const lookX = useMotionValue(0);
  const lookY = useMotionValue(0);
  const look = {
    x: useSpring(lookX, { stiffness: 120, damping: 16 }),
    y: useSpring(lookY, { stiffness: 120, damping: 16 }),
  };

  useEffect(() => {
    if (still || !watchStatement) return;
    lookX.set(-1);
    lookY.set(-1);
    const turnBack = setTimeout(() => {
      lookX.set(0);
      lookY.set(0);
    }, WATCH_STATEMENT_MS);
    return () => clearTimeout(turnBack);
  }, [still, watchStatement, lookX, lookY]);

  // Resubscribing on falling asleep lets the next pointer move report nearness again, which wakes it.
  useEffect(() => {
    const element = button.current;
    if (still || !element) return;
    let pointer = { x: 0, y: 0 };
    let wasNear: boolean | undefined;

    const measure = () => {
      const box = element.getBoundingClientRect();
      const dx = pointer.x - (box.left + box.width * 0.2);
      const dy = pointer.y - (box.top + box.height * 0.35);
      lookX.set(clamp(-1, 1, dx / LOOK_RANGE_PX));
      lookY.set(clamp(-1, 1, dy / LOOK_RANGE_PX));
      const isNear = Math.hypot(dx, dy) < NEAR_PX;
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
  }, [button, still, napping, send, lookX, lookY]);

  return look;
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

function Corgi() {
  const { state, send } = useCompanion();
  const still = useReducedMotion() === true;
  const button = useRef<HTMLButtonElement>(null);
  const hintId = useId();
  const { mode } = state;
  const look = useLook(
    button,
    { still, napping: mode === "napping", watchStatement: state.section === restingCorgi.section },
    send,
  );
  const latestTrick = tricks[(state.tricks - 1) % tricks.length];
  const trick = mode === "trick" ? latestTrick : undefined;
  const pose = mode === "trick" ? latestTrick : restingPoses[mode];

  useNapWhenLeftAlone(mode, send);

  useEffect(() => {
    if (mode !== "trick") return;
    const done = setTimeout(() => send({ type: "trickDone" }), TRICK_MS);
    return () => clearTimeout(done);
  }, [mode, state.tricks, send]);

  function pet(event: ReactPointerEvent) {
    if (event.pointerType === "touch") return;
    send({ type: event.type === "pointerenter" ? "hover" : "leave" });
  }

  return (
    <MotionConfig reducedMotion="user">
      <button
        ref={button}
        type="button"
        data-state={mode}
        aria-label={site.labels.corgiName}
        aria-describedby={hintId}
        onClick={() => send({ type: "activate" })}
        onPointerEnter={pet}
        onPointerLeave={pet}
        className="block w-full cursor-pointer rounded-md"
      >
        <CorgiDrawing pose={pose} look={look} />
      </button>
      <span id={hintId} hidden>
        {site.labels.corgiTricks}
      </span>
      <output className="sr-only">
        {trick ? <span key={state.tricks}>{site.labels[trickLabels[trick]]}</span> : null}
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
    </MotionConfig>
  );
}

// Reserves the corgi's space even while it is elsewhere, so nothing shifts when it leaves or arrives.
export function CorgiDock({ section, className }: { section: string; className?: string }) {
  const { state } = useCompanion();
  const isHere = state.section === section && state.mode !== "travelling";

  return (
    <div className={cn("relative aspect-[214/162] shrink-0", corgiWidth, className)}>
      {isHere ? <Corgi /> : null}
    </div>
  );
}

function CorgiTrot() {
  const { state, send } = useCompanion();
  const look = { x: useMotionValue(0), y: useMotionValue(0) };
  if (state.mode !== "travelling") return null;

  const downward = state.heading === "down";
  // The track spans the viewport and the corgi its own width, so together they run from one edge fully past the other.
  const track = downward ? ["100%", "0%"] : ["0%", "100%"];
  const stride = downward ? ["0%", "-100%"] : ["-100%", "0%"];
  const timing: Transition = { duration: TROT_SECONDS, ease: "linear" };

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 bottom-18 z-20 md:bottom-4"
      initial={{ x: track[0] }}
      animate={{ x: track[1] }}
      transition={timing}
      onAnimationComplete={() => send({ type: "arrived" })}
    >
      <motion.div
        className={corgiWidth}
        initial={{ x: stride[0] }}
        animate={{ x: stride[1] }}
        transition={timing}
      >
        <div className={cn(!downward && "-scale-x-100")}>
          <CorgiDrawing pose="trot" look={look} />
        </div>
      </motion.div>
    </motion.div>
  );
}

export function CorgiProvider({ corgi, children }: { corgi: Companion; children: ReactNode }) {
  return (
    <CorgiContext value={corgi}>
      {children}
      <CorgiTrot />
    </CorgiContext>
  );
}
