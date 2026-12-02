import { type RefObject, useEffect, useRef } from "react";
import {
  type MotionValue,
  animate,
  easeIn,
  easeOut,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
} from "motion/react";
import { cn } from "@/lib/cn";

// Every tile starts blank and turns through the drum in order, so each stops when its own letter comes up.
const DRUM = " ABCDEFGHIJKLMNOPQRSTUVWXYZ.0123456789-";
const STEP_SECONDS = 0.065;

const graphemes = new Intl.Segmenter();

// Letters size against their own tile (cqi); tile widths against the FlapText container.
const sizes = {
  large: {
    maxTile: 74,
    minTile: 30,
    gap: 6,
    rowGap: 10,
    tile: "aspect-[74/112]",
    letter: "text-[length:130cqi]",
  },
  small: {
    maxTile: 30,
    minTile: 20,
    gap: 4,
    rowGap: 4,
    tile: "aspect-[30/44]",
    letter: "text-[length:100cqi]",
  },
};

export const tileFace =
  "rounded-sm bg-flap shadow-flap before:absolute before:inset-x-0 before:top-0 before:h-1/2 before:bg-flap-edge after:absolute after:inset-x-0 after:top-1/2 after:h-px after:-translate-y-1/2 after:bg-board";

const half = "absolute inset-0 flex items-center justify-center rounded-sm";
const upperHalf = `${half} [clip-path:inset(0_0_50%_0)]`;
const lowerHalf = `${half} [clip-path:inset(50%_0_0_0)]`;

const tones = {
  ink: "text-ink",
  amber: "text-amber",
};

type Size = keyof typeof sizes;
type Tone = keyof typeof tones;

function flapWords(text: string, columns: number): string[][] {
  return text
    .toUpperCase()
    .split(/\s+/)
    .filter(Boolean)
    .flatMap((word) => {
      const chars = Array.from(graphemes.segment(word), ({ segment }) => segment);
      return Array.from({ length: Math.ceil(chars.length / columns) }, (_, index) =>
        chars.slice(index * columns, (index + 1) * columns),
      );
    });
}

function widthToFit(columns: number, gap: number): string {
  return `(100cqi - ${(columns - 1) * gap}px) / ${columns}`;
}

// A letter missing from the drum shows once the drum has gone all the way round.
function stepsTo(char: string): number {
  const place = DRUM.indexOf(char);
  return place === -1 ? DRUM.length : place;
}

function faceAt(char: string, step: number): string {
  return step < stepsTo(char) ? DRUM.charAt(step) : char;
}

const tile = "@container relative flex items-center justify-center";

type TileProps = { char: string; size: Size };

function Tile({ char, size }: TileProps) {
  return (
    <span className={cn(tile, tileFace, sizes[size].tile)}>
      <span className={cn("relative", sizes[size].letter)}>{char}</span>
    </span>
  );
}

type FlippingTileProps = TileProps & { clock: MotionValue<number> };

type FlapRefs = Record<
  "letter" | "cover" | "upper" | "lower" | "falling" | "landing",
  RefObject<HTMLSpanElement | null>
>;

// The clock only runs once the tiles are on the page.
function mountedFlaps({ letter, cover, upper, lower, falling, landing }: FlapRefs) {
  if (
    !letter.current ||
    !cover.current ||
    !upper.current ||
    !lower.current ||
    !falling.current ||
    !landing.current
  ) {
    throw new Error("Flaps turn only while they are on the page");
  }
  return {
    letter: letter.current,
    cover: cover.current,
    upper: upper.current,
    lower: lower.current,
    falling: falling.current,
    landing: landing.current,
  };
}

type Flaps = ReturnType<typeof mountedFlaps>;

function showStep(flaps: Flaps, current: string, next: string) {
  flaps.upper.textContent = next;
  flaps.lower.textContent = current;
  flaps.falling.textContent = current;
  flaps.landing.textContent = next;
  flaps.letter.style.visibility = "hidden";
  flaps.cover.style.visibility = "visible";
}

function settle(flaps: Flaps) {
  for (const flap of [flaps.upper, flaps.lower, flaps.falling, flaps.landing]) {
    flap.textContent = "";
  }
  flaps.cover.style.visibility = "hidden";
  flaps.letter.style.visibility = "visible";
}

// The first half of a step the top falls, darkening as it turns from the light; the second half the bottom lands.
function turn({ falling, landing }: Flaps, phase: number) {
  const fallen = easeIn(Math.min(phase, 1));
  falling.style.transform = `rotateX(${-90 * fallen}deg)`;
  falling.style.filter = `brightness(${1 - 0.3 * fallen})`;
  landing.style.transform = `rotateX(${90 * (1 - easeOut(Math.max(phase - 1, 0)))}deg)`;
}

// Each step the old letter's top half falls over the hinge, then the new letter's bottom half lands.
function FlippingTile({ char, size, clock }: FlippingTileProps) {
  const steps = stepsTo(char);
  const shownStep = useRef(-1);
  const letter = useRef<HTMLSpanElement>(null);
  const cover = useRef<HTMLSpanElement>(null);
  const upper = useRef<HTMLSpanElement>(null);
  const lower = useRef<HTMLSpanElement>(null);
  const falling = useRef<HTMLSpanElement>(null);
  const landing = useRef<HTMLSpanElement>(null);

  useMotionValueEvent(clock, "change", (at) => {
    const isSettled = shownStep.current === steps;
    if (isSettled) return;
    const step = Math.min(Math.floor(at), steps);
    const flaps = mountedFlaps({ letter, cover, upper, lower, falling, landing });
    if (step === steps) {
      shownStep.current = steps;
      settle(flaps);
      return;
    }
    if (step !== shownStep.current) {
      shownStep.current = step;
      showStep(flaps, faceAt(char, step), faceAt(char, step + 1));
    }
    turn(flaps, (at - step) * 2);
  });

  // With scripts on, the letter waits blank for the first step; reduced motion shows it at once.
  return (
    <span className={cn(tile, "perspective-near", tileFace, sizes[size].tile)}>
      <span
        ref={letter}
        className={cn("relative motion-safe:in-[.js]:invisible", sizes[size].letter)}
      >
        {char}
      </span>
      <span ref={cover} className={cn("invisible", sizes[size].letter)}>
        <span ref={upper} className={upperHalf} />
        <span ref={lower} className={lowerHalf} />
        <span
          ref={landing}
          className={cn(lowerHalf, "bg-flap shadow-flap [transform:rotateX(90deg)]")}
        />
        <span ref={falling} className={cn(upperHalf, "bg-flap-edge")} />
      </span>
    </span>
  );
}

const lettersIn = (text: string) => Array.from(graphemes.segment(text)).length;

type Props = {
  lines: readonly string[];
  // The widest row, in tiles; by default the longest line fits on one row.
  columns?: number;
  size: Size;
  tone: Tone;
  flipOnMount?: boolean;
};

export function FlapText({ lines, columns: widest, size, tone, flipOnMount = false }: Props) {
  const columns = widest ?? Math.max(...lines.map(lettersIn));
  const reduceMotion = useReducedMotion();
  const clock = useMotionValue(0);
  const { maxTile, minTile, gap, rowGap } = sizes[size];
  const rows = lines.map((line) => flapWords(line, columns));
  const words = rows.flat();
  const longestWord = Math.max(...words.map((chars) => chars.length));
  const lastStep = Math.max(...words.flat().map(stepsTo));
  // Tiles shrink to fit every column down to a legible size, then rows wrap by word; the longest word always fits.
  const tileWidth = `min(${maxTile}px, max(${minTile}px, ${widthToFit(columns, gap)}), ${widthToFit(longestWord, gap)})`;
  const wordGap = `calc(${tileWidth} + ${2 * gap}px)`;

  useEffect(() => {
    if (!flipOnMount || reduceMotion) return;
    const turning = animate(clock, lastStep, {
      duration: lastStep * STEP_SECONDS,
      ease: "linear",
    });
    return () => turning.stop();
  }, [flipOnMount, reduceMotion, clock, lastStep]);

  return (
    <span className="@container block">
      <span className="sr-only">{lines.join(" ")}</span>
      {/* Blank tiles before words that start a row fall outside the board and are clipped. */}
      <span
        aria-hidden="true"
        className={cn("flex flex-wrap overflow-clip font-sign leading-none", tones[tone])}
        style={{
          columnGap: wordGap,
          rowGap,
          maxWidth: `calc(${columns} * ${tileWidth} + ${(columns - 1) * gap}px)`,
        }}
      >
        {/* From md each line holds its own row; narrower, the words of every line flow together. */}
        {rows.map((row, rowIndex) => (
          <span
            key={rowIndex}
            className="contents md:flex md:basis-full md:flex-wrap"
            style={{ columnGap: wordGap, rowGap }}
          >
            {row.map((chars, wordIndex) => (
              <span
                key={wordIndex}
                className="relative grid grid-flow-col"
                style={{ gridAutoColumns: tileWidth, columnGap: gap }}
              >
                <span
                  className={cn("absolute inset-y-0", tileFace)}
                  style={{ width: tileWidth, right: `calc(100% + ${gap}px)` }}
                />
                {chars.map((char, charIndex) =>
                  flipOnMount ? (
                    <FlippingTile key={charIndex} char={char} size={size} clock={clock} />
                  ) : (
                    <Tile key={charIndex} char={char} size={size} />
                  ),
                )}
              </span>
            ))}
          </span>
        ))}
      </span>
    </span>
  );
}
