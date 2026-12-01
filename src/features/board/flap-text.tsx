import { useEffect, useState } from "react";
import { cva } from "class-variance-authority";
import { AnimatePresence, animate, motion, stagger, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";
import { layoutFlaps } from "./layout-flaps";

const DRUM = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const FLIP_SECONDS = 0.1;
const FIRST_SETTLE_SECONDS = 0.4;
const SETTLE_SPREAD_SECONDS = 0.6;

const graphemes = new Intl.Segmenter();

// Letters size against their own tile (cqi), so a board squeezed by its container never overflows.
const sizes = {
  large: {
    tileWidth: 74,
    board: "gap-2.5",
    row: "gap-1.5",
    tile: "aspect-[74/112]",
    letter: "text-[length:130cqi]",
  },
  small: {
    tileWidth: 30,
    board: "gap-1",
    row: "gap-1",
    tile: "aspect-[30/44]",
    letter: "text-[length:100cqi]",
  },
};

const tile = cva(
  "@container relative flex items-center justify-center overflow-hidden rounded-sm bg-flap font-sign leading-none shadow-[inset_0_-2px_0_#000] perspective-near",
  {
    variants: {
      tone: {
        ink: "text-ink",
        amber: "text-amber",
      },
      blank: {
        true: "opacity-55",
        false:
          "before:absolute before:inset-x-0 before:top-0 before:h-1/2 before:bg-flap-edge after:absolute after:inset-x-0 after:top-1/2 after:h-px after:-translate-y-1/2 after:bg-board",
      },
    },
  },
);

type Size = keyof typeof sizes;
type Tone = "ink" | "amber";

function randomFaces(count: number): string[] {
  return Array.from({ length: count }, () => DRUM.charAt(Math.floor(Math.random() * DRUM.length)));
}

type TileProps = {
  char: string;
  size: Size;
  tone: Tone;
  settleAt: number | undefined;
};

function Tile({ char, size, tone, settleAt }: TileProps) {
  const [passingFace, setPassingFace] = useState<string>();
  const blank = char === " ";

  useEffect(() => {
    if (blank || settleAt === undefined) return;
    const faces = randomFaces(Math.round(settleAt / FLIP_SECONDS));
    const flipping = animate(0, faces.length, {
      duration: settleAt,
      ease: "linear",
      onUpdate: (progress) => setPassingFace(faces.at(Math.floor(progress))),
      onStop: () => setPassingFace(undefined),
    });
    return () => flipping.stop();
  }, [blank, settleAt]);

  const face = passingFace ?? char;

  return (
    <span className={cn(tile({ tone, blank }), sizes[size].tile)}>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={face}
          className={cn("relative", sizes[size].letter)}
          initial={{ rotateX: -90 }}
          animate={{ rotateX: 0 }}
          transition={{ duration: FLIP_SECONDS, ease: "easeOut" }}
        >
          {face}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

type Props = {
  text: string;
  columns: number;
  size: Size;
  tone: Tone;
  animate: boolean;
};

export function FlapText({ text, columns, size, tone, animate: flipOnMount }: Props) {
  const reduceMotion = useReducedMotion();
  const flips = flipOnMount && !reduceMotion;
  const settleDelay = stagger(SETTLE_SPREAD_SECONDS / columns);
  const { tileWidth, board, row } = sizes[size];
  const lines = layoutFlaps(text, columns).map((line) =>
    Array.from(graphemes.segment(line), ({ segment }) => segment),
  );

  return (
    <span className="block">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className={cn("flex flex-col", board)}>
        {lines.map((chars, lineIndex) => (
          <span
            key={lineIndex}
            className={cn("grid", row)}
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, ${tileWidth}px))` }}
          >
            {chars.map((char, column) => (
              <Tile
                key={column}
                char={char}
                size={size}
                tone={tone}
                settleAt={flips ? FIRST_SETTLE_SECONDS + settleDelay(column, columns) : undefined}
              />
            ))}
          </span>
        ))}
      </span>
    </span>
  );
}
