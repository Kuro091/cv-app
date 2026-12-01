import { useEffect } from "react";
import { useAnimate, useReducedMotion } from "motion/react";
import { profile } from "@/content/profile";
import { cn } from "@/lib/cn";
import { FLAPS_SETTLED_SECONDS } from "./flap-text";

const FALL_SECONDS = 0.16;
const LAND_SECONDS = 0.2;
const PHOTO_SIZE = 440;

const half = "absolute inset-x-0 h-1/2 overflow-hidden";

export function Portrait({ className }: { className?: string }) {
  const reduceMotion = useReducedMotion();
  const [scope, animate] = useAnimate<HTMLDivElement>();

  // The photo is in place before scripts run; with motion a blank flap covers it and falls away as the statement settles.
  useEffect(() => {
    if (reduceMotion) return;
    const flip = animate([
      [
        "[data-testid=portrait-blank-top]",
        { rotateX: [0, -90] },
        { duration: FALL_SECONDS, ease: "easeIn", at: FLAPS_SETTLED_SECONDS - FALL_SECONDS },
      ],
      [
        "[data-testid=portrait-photo-bottom]",
        { rotateX: [90, 0] },
        { duration: LAND_SECONDS, ease: "easeOut" },
      ],
    ]);
    return () => flip.complete();
  }, [animate, reduceMotion]);

  return (
    <div
      className={cn(
        "relative aspect-square rounded-sm bg-flap p-1.5 shadow-[inset_0_-2px_0_#000]",
        className,
      )}
    >
      <div
        ref={scope}
        className="relative size-full overflow-hidden rounded-xs perspective-midrange"
      >
        <img
          src={profile.portrait}
          alt={profile.name}
          width={PHOTO_SIZE}
          height={PHOTO_SIZE}
          className="size-full object-cover"
        />
        <div className={cn(half, "bottom-0 bg-flap")} />
        <div data-testid="portrait-photo-bottom" className={cn(half, "bottom-0 origin-top")}>
          <img
            src={profile.portrait}
            alt=""
            width={PHOTO_SIZE}
            height={PHOTO_SIZE}
            className="absolute bottom-0 h-[200%] w-full max-w-none object-cover"
          />
          <div className="absolute inset-0 bg-board/15" />
        </div>
        <div
          data-testid="portrait-blank-top"
          style={{ transform: "rotateX(-90deg)" }}
          className={cn(half, "top-0 origin-bottom bg-flap-edge")}
        />
      </div>
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-board"
      />
    </div>
  );
}
