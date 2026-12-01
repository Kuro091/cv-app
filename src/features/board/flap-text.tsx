import { useEffect, useState } from "react";
import { AnimatePresence, animate, motion, stagger, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";

const DRUM = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const FLIP_SECONDS = 0.1;
const FIRST_SETTLE_SECONDS = 0.4;
const SETTLE_SPREAD_SECONDS = 0.6;
export const FLAPS_SETTLED_SECONDS = FIRST_SETTLE_SECONDS + SETTLE_SPREAD_SECONDS;

const graphemes = new Intl.Segmenter();

// Letters size against their own tile (cqi); tile widths against the FlapText container.
const sizes = {
  large: {
    maxTile: 74,
    minTile: 32,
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

const tileFace =
  "rounded-sm bg-flap shadow-[inset_0_-2px_0_#000] before:absolute before:inset-x-0 before:top-0 before:h-1/2 before:bg-flap-edge after:absolute after:inset-x-0 after:top-1/2 after:h-px after:-translate-y-1/2 after:bg-board";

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

  useEffect(() => {
    if (settleAt === undefined) return;
    const faces = randomFaces(Math.round(settleAt / FLIP_SECONDS));
    const flipping = animate(0, faces.length, {
      duration: settleAt,
      ease: "linear",
      onUpdate: (progress) => setPassingFace(faces.at(Math.floor(progress))),
      onStop: () => setPassingFace(undefined),
    });
    return () => flipping.stop();
  }, [settleAt]);

  const face = passingFace ?? char;

  return (
    <span
      className={cn(
        "@container relative flex items-center justify-center overflow-hidden font-sign leading-none perspective-near",
        tileFace,
        tones[tone],
        sizes[size].tile,
      )}
    >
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
  const { maxTile, minTile, gap, rowGap } = sizes[size];
  const words = flapWords(text, columns);
  const longestWord = Math.max(...words.map((chars) => chars.length));
  const tileCount = words.flat().length;
  const settleDelay = stagger(SETTLE_SPREAD_SECONDS / tileCount);
  const wordStarts = words.map((_, index) => words.slice(0, index).flat().length);
  // Tiles shrink to fit every column down to a legible size, then rows wrap by word; the longest word always fits.
  const tileWidth = `min(${maxTile}px, max(${minTile}px, ${widthToFit(columns, gap)}), ${widthToFit(longestWord, gap)})`;

  return (
    <span className="@container block">
      <span className="sr-only">{text}</span>
      {/* Blank tiles before words that start a row fall outside the board and are clipped. */}
      <span
        aria-hidden="true"
        className="flex flex-wrap overflow-clip"
        style={{
          columnGap: `calc(${tileWidth} + ${2 * gap}px)`,
          rowGap,
          maxWidth: `calc(${columns} * ${tileWidth} + ${(columns - 1) * gap}px)`,
        }}
      >
        {words.map((chars, wordIndex) => (
          <span
            key={wordIndex}
            className="relative grid grid-flow-col"
            style={{ gridAutoColumns: tileWidth, columnGap: gap }}
          >
            <span
              className="absolute inset-y-0 rounded-sm bg-flap opacity-55"
              style={{ width: tileWidth, right: `calc(100% + ${gap}px)` }}
            />
            {chars.map((char, charIndex) => (
              <Tile
                key={charIndex}
                char={char}
                size={size}
                tone={tone}
                settleAt={
                  flips
                    ? FIRST_SETTLE_SECONDS +
                      settleDelay(wordStarts[wordIndex] + charIndex, tileCount)
                    : undefined
                }
              />
            ))}
          </span>
        ))}
      </span>
    </span>
  );
}
