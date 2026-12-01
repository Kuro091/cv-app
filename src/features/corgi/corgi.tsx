import {
  type PointerEvent as ReactPointerEvent,
  type Ref,
  type RefObject,
  useEffect,
  useId,
  useImperativeHandle,
  useReducer,
  useRef,
  useState,
} from "react";
import {
  MotionConfig,
  cancelFrame,
  clamp,
  frame,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import { site } from "@/content/site";
import { cn } from "@/lib/cn";
import { type CorgiPose, CorgiDrawing } from "./corgi-drawing";
import { type CorgiEvent, type CorgiState, corgiReducer } from "./corgi-machine";

const NAP_AFTER_MS = 20_000;
const TRICK_MS = 1600;
const WATCH_STATEMENT_MS = 1800;
const TROT_SECONDS = 2.4;
const NEAR_PX = 240;
const LOOK_RANGE_PX = 360;

const tricks = ["sit", "spin", "bark"] as const satisfies readonly CorgiPose[];

const restingPoses: Record<Exclude<CorgiState, "trick">, CorgiPose> = {
  idle: "stand",
  watching: "alert",
  petted: "petted",
  napping: "nap",
  travelling: "stand",
};

const sizes = {
  small: "w-20",
  large: "w-20 md:w-32 lg:w-36",
};

const inputEvents = ["pointermove", "pointerdown", "keydown", "scroll"] as const;

export type CorgiHandle = { travel: (sectionId: string) => void };

type Props = {
  size: keyof typeof sizes;
  onTrick?: () => void;
  ref?: Ref<CorgiHandle>;
};

type Send = (event: CorgiEvent) => void;

function useLook(
  button: RefObject<HTMLButtonElement | null>,
  still: boolean,
  napping: boolean,
  send: Send,
) {
  const lookX = useMotionValue(0);
  const lookY = useMotionValue(0);
  const look = {
    x: useSpring(lookX, { stiffness: 120, damping: 16 }),
    y: useSpring(lookY, { stiffness: 120, damping: 16 }),
  };

  useEffect(() => {
    if (still) return;
    lookX.set(-1);
    lookY.set(-1);
    const turnBack = setTimeout(() => {
      lookX.set(0);
      lookY.set(0);
    }, WATCH_STATEMENT_MS);
    return () => clearTimeout(turnBack);
  }, [still, lookX, lookY]);

  // Measures once per animation frame and dispatches only when nearness changes, so following the pointer never re-renders.
  // Subscribing afresh on falling asleep makes the next pointer move report nearness again, which wakes it.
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

function useNapWhenLeftAlone(state: CorgiState, send: Send) {
  useEffect(() => {
    if (state !== "idle" && state !== "watching") return;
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
  }, [state, send]);
}

export function Corgi({ size, onTrick, ref }: Props) {
  const still = useReducedMotion() === true;
  const [state, send] = useReducer(corgiReducer, "idle");
  const [tricksDone, setTricksDone] = useState(0);
  const button = useRef<HTMLButtonElement>(null);
  const hintId = useId();
  const look = useLook(button, still, state === "napping", send);
  const pose = state === "trick" ? tricks[(tricksDone - 1) % tricks.length] : restingPoses[state];

  useNapWhenLeftAlone(state, send);

  useImperativeHandle(
    ref,
    () => ({
      travel: (sectionId) => {
        if (still) return;
        send({ type: "travel", to: sectionId });
      },
    }),
    [still],
  );

  // A new trick while one is playing restarts the clock.
  useEffect(() => {
    if (state !== "trick") return;
    const done = setTimeout(() => send({ type: "trickDone" }), TRICK_MS);
    return () => clearTimeout(done);
  }, [state, tricksDone]);

  function doTrick() {
    setTricksDone((count) => count + 1);
    send({ type: "activate" });
    onTrick?.();
  }

  function pet(event: ReactPointerEvent) {
    if (event.pointerType === "touch") return;
    send({ type: event.type === "pointerenter" ? "hover" : "leave" });
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className={cn("relative shrink-0", sizes[size])}>
        <button
          ref={button}
          type="button"
          data-state={state}
          aria-label={site.labels.corgiName}
          aria-describedby={hintId}
          onClick={doTrick}
          onPointerEnter={pet}
          onPointerLeave={pet}
          className={cn(
            "block w-full cursor-pointer rounded-md transition-opacity duration-(--motion-quick) ease-out",
            state === "travelling" && "opacity-0",
          )}
        >
          <CorgiDrawing pose={pose} look={look} />
        </button>
        <span id={hintId} hidden>
          {site.labels.corgiTricks}
        </span>
        <span aria-live="polite" className="absolute bottom-full left-0">
          {state === "trick" ? (
            <motion.span
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: "spring", stiffness: 420, damping: 20 }}
              className="relative block origin-bottom-left rounded-md bg-ink px-3 py-1 font-sign text-lg tracking-[0.08em] whitespace-nowrap text-board uppercase after:absolute after:top-full after:left-4 after:border-x-[6px] after:border-t-[8px] after:border-x-transparent after:border-t-ink"
            >
              {site.labels.corgiBark}
            </motion.span>
          ) : null}
        </span>
        {state === "travelling" ? (
          <motion.div
            aria-hidden="true"
            className={cn("pointer-events-none fixed bottom-18 z-20 md:bottom-4", sizes[size])}
            initial={{ left: "100%", x: "0%" }}
            animate={{ left: "0%", x: "-100%" }}
            transition={{ duration: TROT_SECONDS, ease: "linear" }}
            onAnimationComplete={() => send({ type: "arrived" })}
          >
            <CorgiDrawing pose="trot" look={look} />
          </motion.div>
        ) : null}
      </div>
    </MotionConfig>
  );
}
