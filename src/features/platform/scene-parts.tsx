import { Edges, Html, Line } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef, type ReactNode } from "react";
import {
  Color,
  CurvePath,
  LineCurve3,
  QuadraticBezierCurve3,
  Vector3,
  type Curve,
  type Group,
} from "three";
import { cn } from "@/lib/cn";
import { labelLines, type HighlightTone } from "./architecture-drawing";
import type { ArchitectureLayout } from "./layout-architecture";

type PlacedNode = ArchitectureLayout["nodes"][number];
type NodeKind = PlacedNode["kind"];
type Point = ArchitectureLayout["edges"][number]["points"][number];
type Box = [number, number, number];

export const NODE_WIDTH = 3;
export const NODE_DEPTH = 1.6;
export const SLAB_HEIGHT = 0.3;
const SLAB_MARGIN = 1;
// Around a plate's lettering, in pixels: its padding and border across, and its padding, border and the gap below it down.
const PLATE_ACROSS = 14;
const PLATE_DOWN = 10;
const TRACK_HEIGHT = 0.03;
const CORNER_RADIUS = 0.7;
const CAR_LENGTH = 0.8;
const CAR_GAP = 0.95;
const ROOF_SHARE = 0.4;
const TOP_FACE = 2;
const BOX_FACES = [0, 1, 2, 3, 4, 5];

// three.js cannot read CSS variables; read from the canvas so the platform's line color cascades in.
export function usePalette() {
  const canvas = useThree((state) => state.gl.domElement);
  return useMemo(() => {
    const style = getComputedStyle(canvas);
    const read = (property: string) => style.getPropertyValue(property).trim();
    return {
      board: read("--color-board"),
      flap: read("--color-flap"),
      flapEdge: read("--color-flap-edge"),
      ink: read("--color-ink"),
      dim: read("--color-dim"),
      line: read("--line"),
    };
  }, [canvas]);
}

type Palette = ReturnType<typeof usePalette>;

const mix = (from: string, to: string, share: number) =>
  `#${new Color(from).lerp(new Color(to), share).getHexString()}`;

// Roofs take the line's color, so every building is lighter on top than on its sides.
const tones = {
  plain: (palette: Palette) => ({
    side: palette.flapEdge,
    roof: mix(palette.board, palette.line, ROOF_SHARE),
    outline: palette.dim,
    track: palette.line,
    trackWidth: 2,
  }),
  lit: (palette: Palette) => ({
    side: palette.flapEdge,
    roof: palette.line,
    outline: palette.ink,
    track: palette.line,
    trackWidth: 4.5,
  }),
  back: (palette: Palette) => ({
    side: palette.flap,
    roof: palette.flapEdge,
    outline: palette.flapEdge,
    track: palette.flapEdge,
    trackWidth: 1.5,
  }),
} satisfies Record<HighlightTone, (palette: Palette) => object>;

type Tones = ReturnType<(typeof tones)["plain"]>;

export function toned(palette: Palette, tone: HighlightTone): Tones {
  return tones[tone](palette);
}

const plateTones = {
  plain: "border-flap-edge bg-flap text-ink",
  lit: "border-(--line) bg-(--line) text-board",
  back: "border-flap-edge bg-flap text-ink opacity-30",
} satisfies Record<HighlightTone, string>;

type BodyProps = { size: Box; position: Box; side: string; top?: string; outline?: string };

function Body({ size, position, side, top = side, outline }: BodyProps) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      {BOX_FACES.map((face) => (
        <meshLambertMaterial
          key={face}
          attach={`material-${face}`}
          color={face === TOP_FACE ? top : side}
        />
      ))}
      {outline && <Edges color={outline} />}
    </mesh>
  );
}

// The slab runs a margin round the buildings, or further forward where plates hang below the front row.
export function slabBounds(nodes: PlacedNode[], frontReach = 0) {
  const xs = nodes.map((node) => node.x);
  const zs = nodes.map((node) => node.z);
  return {
    left: Math.min(...xs) - NODE_WIDTH / 2 - SLAB_MARGIN,
    right: Math.max(...xs) + NODE_WIDTH / 2 + SLAB_MARGIN,
    back: Math.min(...zs) - NODE_DEPTH / 2 - SLAB_MARGIN,
    front: Math.max(...zs) + NODE_DEPTH / 2 + Math.max(SLAB_MARGIN, frontReach),
  };
}

type SlabProps = { nodes: PlacedNode[]; front: number; palette: Palette };

export function Slab({ nodes, front: frontReach, palette }: SlabProps) {
  const { left, right, back, front } = slabBounds(nodes, frontReach);

  return (
    <Body
      size={[right - left, SLAB_HEIGHT, front - back]}
      position={[(left + right) / 2, -SLAB_HEIGHT / 2, (back + front) / 2]}
      side={palette.board}
      top={palette.flap}
      outline={palette.flapEdge}
    />
  );
}

type PartProps = { tones: Tones; palette: Palette };

function Platform({ tones, palette }: PartProps) {
  return (
    <>
      <Body
        size={[NODE_WIDTH, 0.3, NODE_DEPTH]}
        position={[0, 0.15, 0]}
        side={tones.side}
        top={tones.roof}
        outline={tones.outline}
      />
      <Body
        size={[NODE_WIDTH, 0.04, 0.14]}
        position={[0, 0.32, NODE_DEPTH / 2 - 0.07]}
        side={palette.ink}
      />
    </>
  );
}

function Station({ tones }: PartProps) {
  return (
    <>
      <Body
        size={[NODE_WIDTH - 0.2, 0.8, NODE_DEPTH - 0.2]}
        position={[0, 0.4, 0]}
        side={tones.side}
        outline={tones.outline}
      />
      <Body
        size={[NODE_WIDTH + 0.1, 0.1, NODE_DEPTH + 0.1]}
        position={[0, 0.85, 0]}
        side={tones.side}
        top={tones.roof}
        outline={tones.outline}
      />
    </>
  );
}

// Parked wagons on a short spur: messages waiting their turn.
function Siding({ tones }: PartProps) {
  return (
    <>
      <Body size={[NODE_WIDTH, 0.08, NODE_DEPTH - 0.2]} position={[0, 0.04, 0]} side={tones.side} />
      {[-0.3, 0.3].map((z) => (
        <Body key={z} size={[NODE_WIDTH, 0.05, 0.06]} position={[0, 0.1, z]} side={tones.track} />
      ))}
      {[-0.95, 0, 0.95].map((x) => (
        <Body
          key={x}
          size={[0.8, 0.4, 0.7]}
          position={[x, 0.33, 0]}
          side={tones.side}
          top={tones.roof}
          outline={tones.outline}
        />
      ))}
    </>
  );
}

function Depot({ tones }: PartProps) {
  return (
    <>
      <Body
        size={[NODE_WIDTH - 0.2, 0.6, NODE_DEPTH - 0.2]}
        position={[0, 0.3, 0]}
        side={tones.side}
        outline={tones.outline}
      />
      {/* A three-sided cylinder lying along x, apex up, is a gable roof. */}
      <mesh position={[0, 0.98, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.75, 0.75, NODE_WIDTH, 3, 1, false, Math.PI / 2]} />
        <meshLambertMaterial color={tones.roof} flatShading />
        <Edges color={tones.outline} />
      </mesh>
    </>
  );
}

function Signal({ tones }: PartProps) {
  return (
    <>
      <Body size={[NODE_WIDTH, 0.06, NODE_DEPTH]} position={[0, 0.03, 0]} side={tones.side} />
      {[-1.3, 1.3].map((x) => (
        <Body key={x} size={[0.1, 1.2, 0.1]} position={[x, 0.6, 0]} side={tones.outline} />
      ))}
      <Body size={[2.8, 0.12, 0.12]} position={[0, 1.2, 0]} side={tones.outline} />
      {[-0.5, 0.5].map((x) => (
        <Body
          key={x}
          size={[0.34, 0.4, 0.18]}
          position={[x, 0.94, 0]}
          side={tones.side}
          top={tones.roof}
          outline={tones.outline}
        />
      ))}
    </>
  );
}

const parts = {
  client: { Part: Platform, height: 0.35 },
  service: { Part: Station, height: 0.9 },
  queue: { Part: Siding, height: 0.55 },
  store: { Part: Depot, height: 1.2 },
  external: { Part: Signal, height: 1.25 },
} satisfies Record<NodeKind, { Part: (props: PartProps) => ReactNode; height: number }>;

export const nodeHeight = (kind: NodeKind) => parts[kind].height;

export type Lettering = { width: (text: string) => number; lineHeight: number };

// Measures plate lettering as the label layer sets it, so the camera can frame plates before they render.
export function plateLettering(labels: HTMLElement): Lettering {
  const context = document.createElement("canvas").getContext("2d");
  if (!context) throw new Error("Plates are measured on a 2D canvas");
  const style = getComputedStyle(labels);
  context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  // Letter spacing is added by hand; not every canvas applies its own.
  const tracking = Number.parseFloat(style.letterSpacing);
  return {
    width: (text) => context.measureText(text.toUpperCase()).width + tracking * text.length,
    lineHeight: Number.parseFloat(style.lineHeight),
  };
}

export function plateSize(label: string, plateWidth: number, lettering: Lettering) {
  const lines = labelLines(label, (line) => lettering.width(line) <= plateWidth - PLATE_ACROSS);
  const longest = Math.max(...lines.map(lettering.width)) + PLATE_ACROSS;
  // A plate whose name wraps runs its full width; a word longer than that widens it.
  const width = lines.length > 1 ? Math.max(plateWidth, longest) : longest;
  return { width, height: lines.length * lettering.lineHeight + PLATE_DOWN };
}

// A plate stands on its roof, or hangs from the front edge of its building's ground.
const plateSides = {
  above: {
    at: (kind: NodeKind) => [0, nodeHeight(kind), 0],
    hang: "translate(-50%, -100%)",
    gap: "pb-1",
  },
  below: { at: () => [0, 0, NODE_DEPTH / 2], hang: "translate(-50%, 0)", gap: "pt-1" },
} satisfies Record<string, { at: (kind: NodeKind) => Box; hang: string; gap: string }>;

const plateSide = (below: boolean) => plateSides[below ? "below" : "above"];

export const plateAnchor = (kind: NodeKind, below: boolean): Box => plateSide(below).at(kind);

type NodeModelProps = {
  node: PlacedNode;
  palette: Palette;
  tone: HighlightTone;
  labels: HTMLElement;
  plateWidth: number;
  plateBelow: boolean;
};

export function NodeModel({ node, palette, tone, labels, plateWidth, plateBelow }: NodeModelProps) {
  const { Part } = parts[node.kind];
  const side = plateSide(plateBelow);

  return (
    <group position={[node.x, 0, node.z]}>
      <Part tones={toned(palette, tone)} palette={palette} />
      {/* The plate stands clear of the building, so the building stays in view beside it. */}
      <Html
        position={side.at(node.kind)}
        style={{ transform: side.hang }}
        portal={{ current: labels }}
        pointerEvents="none"
        zIndexRange={[100, 0]}
        className={side.gap}
      >
        {/* A long word widens its plate rather than shrinking the lettering. */}
        <span
          style={{ maxWidth: plateWidth }}
          className={cn(
            "block w-max min-w-min rounded-sm border px-1.5 py-0.5 text-center transition-[opacity,background-color,border-color,color] duration-(--motion-quick) ease-out",
            plateTones[tone],
          )}
        >
          {node.label}
        </span>
      </Html>
    </group>
  );
}

const atTrackHeight = ([x, , z]: Point) => new Vector3(x, TRACK_HEIGHT, z);

// Straight runs joined by rounded corners; a corner never takes more than half of either run.
export function trackCurve(points: Point[]): CurvePath<Vector3> {
  const path = new CurvePath<Vector3>();
  const corners = points.map(atTrackHeight);
  const last = corners.reduce((from, corner, index) => {
    const next = corners.at(index + 1);
    if (index === 0 || !next) return from;
    const previous = corners[index - 1];
    const radius = Math.min(
      CORNER_RADIUS,
      corner.distanceTo(previous) / 2,
      corner.distanceTo(next) / 2,
    );
    const entry = corner.clone().addScaledVector(previous.clone().sub(corner).normalize(), radius);
    const exit = corner.clone().addScaledVector(next.clone().sub(corner).normalize(), radius);
    path.add(new LineCurve3(from, entry));
    path.add(new QuadraticBezierCurve3(entry, corner, exit));
    return exit;
  }, corners[0]);
  path.add(new LineCurve3(last, corners[corners.length - 1]));
  return path;
}

const heading = (tangent: Vector3) => Math.atan2(-tangent.z, tangent.x);

type TrackProps = {
  curve: Curve<Vector3>;
  dash: readonly [number, number] | undefined;
  tones: Tones;
};

export function Track({ curve, dash, tones }: TrackProps) {
  const points = useMemo(() => curve.getSpacedPoints(Math.ceil(curve.getLength() * 8)), [curve]);
  const dashing = dash ? { dashed: true, dashSize: dash[0], gapSize: dash[1] } : {};

  return <Line points={points} color={tones.track} lineWidth={tones.trackWidth} {...dashing} />;
}

// Trains leave one building's wall and stop at the next one's instead of running through their middles.
export function alongTrack(curve: Curve<Vector3>, progress: number, carsBehind: number): number {
  const length = curve.getLength();
  const start = NODE_WIDTH / 2 / length;
  const end = 1 - start;
  return Math.max(0, start + (end - start) * progress - (carsBehind * CAR_GAP) / length);
}

type CarProps = {
  curve: Curve<Vector3>;
  progress: () => number;
  carsBehind: number;
  color: string;
  palette: Palette;
};

function Car({ curve, progress, carsBehind, color, palette }: CarProps) {
  const ref = useRef<Group>(null);

  useFrame(() => {
    const car = ref.current;
    if (!car) return;
    const t = alongTrack(curve, progress(), carsBehind);
    car.position.copy(curve.getPointAt(t));
    car.rotation.y = heading(curve.getTangentAt(t));
  });

  return (
    <group ref={ref}>
      <Body
        size={[CAR_LENGTH, 0.3, 0.34]}
        position={[0, 0.2, 0]}
        side={color}
        outline={palette.board}
      />
      {carsBehind === 0 && (
        <Body
          size={[0.05, 0.12, 0.24]}
          position={[CAR_LENGTH / 2 + 0.02, 0.22, 0]}
          side={palette.ink}
        />
      )}
    </group>
  );
}

type TrainProps = Omit<CarProps, "carsBehind"> & { cars: number };

export function Train({ cars, ...car }: TrainProps) {
  return Array.from({ length: cars }, (_, carsBehind) => (
    <Car key={carsBehind} carsBehind={carsBehind} {...car} />
  ));
}
