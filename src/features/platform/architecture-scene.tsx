import { OrbitControls, OrthographicCamera } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { clamp, useMotionValueEvent, useReducedMotion, type MotionValue } from "motion/react";
import { Fragment, useMemo, useRef, useState } from "react";
import { Vector3 } from "three";
import type { Architecture } from "@/content/schema";
import { site } from "@/content/site";
import { cn } from "@/lib/cn";
import {
  ArchitectureCaption,
  architectureFrame,
  crossFade,
  frameMinHeight,
  highlightTone,
  sceneTracks,
} from "./architecture-drawing";
import { layoutArchitecture, type ArchitectureLayout } from "./layout-architecture";
import {
  NODE_DEPTH,
  NODE_WIDTH,
  plateAnchor,
  NodeModel,
  SLAB_HEIGHT,
  Slab,
  Track,
  Train,
  nodeHeight,
  plateLettering,
  plateSize,
  type Lettering,
  slabBounds,
  toned,
  trackCurve,
  usePalette,
} from "./scene-parts";

type Point = [number, number, number];
type Size = { width: number; height: number };
type Spread = { column: number; row: number };

const POLAR = 0.9;
// The camera looks across the yard at an angle, so each building shows a side as well as its front.
const TURNS = { tall: -0.3, wide: -0.45 };
const ORBIT_REACH = Math.PI / 4;
const CAMERA_DISTANCE = 80;
// A canvas not clearly wider than tall, such as the column beside the decisions, is treated as tall.
const NEAR_SQUARE = 1.3;
// The drawing's layout is spaced for flat boxes; buildings seen from an angle need at least this much more room.
const LEAST_SPREAD: Spread = { column: 1.5, row: 1.8 };
const MOST_GROWTH = 4;
// Where plates crowd, the buildings spread further apart, in these steps.
const ROOMS = [1, 1.25, 1.5, 2];
// Trains stop halfway along their tracks when motion is reduced.
const RESTING_PROGRESS = 0.5;
const RUN_SECONDS = 2.4;
const PLATE_RANGE = [80, 160] as const;
const PLATE_SHARE = 0.6;
const FIT_MARGIN = 1.03;
const SEARCH_STEPS = 30;
// Plates aim wider apart than the 8px the page keeps, so rounding on screen never closes the gap.
const PLATE_GAP = 12;
// Within this share of the best zoom, the frame counts as filled.
const FILLED = 0.99;

const extent = (values: number[]) => Math.max(...values) - Math.min(...values);

// A wide yard in a tall canvas runs its columns down the screen.
function arrange(layout: ArchitectureLayout, swap: boolean, spread: Spread): ArchitectureLayout {
  const place = ([x, y, z]: Point): Point => {
    const across = x * spread.column;
    const down = z * spread.row;
    return swap ? [down, y, across] : [across, y, down];
  };
  return {
    nodes: layout.nodes.map((node) => {
      const [x, , z] = place([node.x, 0, node.z]);
      return { ...node, x, z };
    }),
    edges: layout.edges.map((edge) => ({ ...edge, points: edge.points.map(place) })),
  };
}

// Where a point lands on the screen, in world units, for a camera at POLAR and the given azimuth.
function project([x, y, z]: Point, azimuth: number): [number, number] {
  const across = x * Math.cos(azimuth) - z * Math.sin(azimuth);
  const up =
    y * Math.sin(POLAR) - Math.cos(POLAR) * (x * Math.sin(azimuth) + z * Math.cos(azimuth));
  return [across, up];
}

type Extent = { at: [number, number]; left: number; right: number; bottom: number; top: number };

// Staggered plates alternate lane by lane: one above its roof, the next below its building's front.
function platesBelow(yard: ArchitectureLayout, { stagger }: Pose): Set<string> {
  if (!stagger) return new Set();
  const lanes = [...new Set(yard.nodes.map((node) => node.x))].toSorted((a, b) => a - b);
  return new Set(
    yard.nodes.filter((node) => lanes.indexOf(node.x) % 2 === 1).map((node) => node.id),
  );
}

function plateExtents(yard: ArchitectureLayout, pose: Pose): Extent[] {
  const { azimuth, plateWidth, lettering } = pose;
  const below = platesBelow(yard, pose);
  return yard.nodes.map((node) => {
    const { width, height } = plateSize(node.label, plateWidth, lettering);
    const hangs = below.has(node.id);
    const [across, up, down] = plateAnchor(node.kind, hangs);
    return {
      at: project([node.x + across, up, node.z + down], azimuth),
      left: -width / 2,
      right: width / 2,
      bottom: hangs ? -height : 0,
      top: hangs ? 0 : height,
    };
  });
}

// The slab, every roof and every name plate; plates keep their pixel size whatever the zoom.
function extentsOf(yard: ArchitectureLayout, pose: Pose): Extent[] {
  const { azimuth } = pose;
  const point = (at: Point): Extent => ({
    at: project(at, azimuth),
    left: 0,
    right: 0,
    bottom: 0,
    top: 0,
  });
  const slab = slabBounds(yard.nodes);
  const slabCorners = [slab.left, slab.right].flatMap((x) =>
    [slab.back, slab.front].flatMap((z) => [0, -SLAB_HEIGHT].map((y) => point([x, y, z]))),
  );
  const roofs = yard.nodes.flatMap((node) =>
    [-1, 1].flatMap((side) =>
      [-1, 1].map((end) =>
        point([
          node.x + (side * NODE_WIDTH) / 2,
          nodeHeight(node.kind),
          node.z + (end * NODE_DEPTH) / 2,
        ]),
      ),
    ),
  );
  return [...slabCorners, ...roofs, ...plateExtents(yard, pose)];
}

const placed = ({ at, left, right, bottom, top }: Extent, zoom: number) => ({
  left: at[0] * zoom + left,
  right: at[0] * zoom + right,
  bottom: at[1] * zoom + bottom,
  top: at[1] * zoom + top,
});

function pixelBounds(extents: Extent[], zoom: number) {
  const boxes = extents.map((item) => placed(item, zoom));
  return {
    left: Math.min(...boxes.map((box) => box.left)),
    right: Math.max(...boxes.map((box) => box.right)),
    bottom: Math.min(...boxes.map((box) => box.bottom)),
    top: Math.max(...boxes.map((box) => box.top)),
  };
}

// The largest value between low and high that still passes, found by halving.
function largest(low: number, high: number, passes: (value: number) => boolean): number {
  let [floor, ceiling] = [low, high];
  for (let step = 0; step < SEARCH_STEPS; step += 1) {
    const middle = (floor + ceiling) / 2;
    [floor, ceiling] = passes(middle) ? [middle, ceiling] : [floor, middle];
  }
  return floor;
}

// The largest zoom whose slab, roofs and plates fit the canvas, and the pixel point to centre on.
function fit(extents: Extent[], size: Size) {
  const zoom = largest(0, size.width, (candidate) => {
    const bounds = pixelBounds(extents, candidate);
    return (
      (bounds.right - bounds.left) * FIT_MARGIN <= size.width &&
      (bounds.top - bounds.bottom) * FIT_MARGIN <= size.height
    );
  });
  const bounds = pixelBounds(extents, zoom);
  return {
    zoom,
    center: [(bounds.left + bounds.right) / 2, (bounds.bottom + bounds.top) / 2],
    fillsWidth: (bounds.right - bounds.left) * FIT_MARGIN > size.width * FILLED,
  };
}

type Pose = {
  swap: boolean;
  azimuth: number;
  stagger: boolean;
  room: number;
  plateWidth: number;
  lettering: Lettering;
};

// The yard spreads along whichever way it leaves room, until it fills the frame both ways.
function filledYard(layout: ArchitectureLayout, size: Size, pose: Pose) {
  const { swap, room } = pose;
  const base = { column: LEAST_SPREAD.column * room, row: LEAST_SPREAD.row * room };
  const framed = (spread: Spread) => {
    const yard = arrange(layout, swap, spread);
    return { yard, ...fit(extentsOf(yard, pose), size) };
  };
  const least = framed(base);
  const growsRows = least.fillsWidth !== swap;
  const grown = (growth: number) =>
    framed(
      growsRows ? { ...base, row: base.row * growth } : { ...base, column: base.column * growth },
    );
  return grown(largest(1, MOST_GROWTH, (growth) => grown(growth).zoom >= least.zoom * FILLED));
}

const gapBetween = (a: ReturnType<typeof placed>, b: ReturnType<typeof placed>) =>
  Math.max(a.left - b.right, b.left - a.right, a.bottom - b.top, b.bottom - a.top);

// The narrowest clear space between any two plates, in pixels; negative where two overlap.
function plateClearance(yard: ArchitectureLayout, zoom: number, pose: Pose) {
  const boxes = plateExtents(yard, pose).map((plate) => placed(plate, zoom));
  return Math.min(
    ...boxes.flatMap((box, index) => boxes.slice(index + 1).map((other) => gapBetween(box, other))),
  );
}

function frameYard(layout: ArchitectureLayout, size: Size, lettering: Lettering) {
  const tall = size.width < size.height * NEAR_SQUARE;
  const lanesAcross = (swap: boolean) =>
    new Set(layout.nodes.map((node) => (swap ? node.z : node.x))).size;
  // A tall canvas lays the yard with the fewest plates side by side, a wide yard's columns down the screen on a tie.
  const wideYard =
    extent(layout.nodes.map((node) => node.x)) > extent(layout.nodes.map((node) => node.z));
  const swaps = tall
    ? [wideYard, !wideYard].toSorted((a, b) => lanesAcross(a) - lanesAcross(b))
    : [false];
  // Plates side by side share the canvas's own width, whatever the window: a phone, or the column beside the decisions.
  const plateWidth = (swap: boolean) =>
    clamp(PLATE_RANGE[0], PLATE_RANGE[1], (size.width / lanesAcross(swap)) * PLATE_SHARE);
  // The yard turns, keeps plates above roofs and keeps buildings close, each only while plates stay apart.
  const views = [
    { azimuth: tall ? TURNS.tall : TURNS.wide, stagger: false },
    { azimuth: 0, stagger: false },
    { azimuth: 0, stagger: true },
  ];
  const poses = ROOMS.flatMap((room) =>
    swaps.flatMap((swap) =>
      views.map((view) => ({ ...view, swap, room, plateWidth: plateWidth(swap), lettering })),
    ),
  );
  const framings = poses.map((pose) => () => {
    const filled = filledYard(layout, size, pose);
    return { pose, ...filled, clearance: plateClearance(filled.yard, filled.zoom, pose) };
  });
  let framing = framings[0]();
  for (const next of framings.slice(1)) {
    if (framing.clearance >= PLATE_GAP) break;
    const candidate = next();
    if (candidate.clearance > framing.clearance) framing = candidate;
  }
  const { pose, yard, zoom, center } = framing;

  const right = new Vector3(Math.cos(pose.azimuth), 0, -Math.sin(pose.azimuth));
  const up = new Vector3(
    -Math.cos(POLAR) * Math.sin(pose.azimuth),
    Math.sin(POLAR),
    -Math.cos(POLAR) * Math.cos(pose.azimuth),
  );
  const offset = right
    .multiplyScalar(-center[0] / zoom)
    .addScaledVector(up, -center[1] / zoom)
    .toArray();
  const camera = new Vector3()
    .setFromSphericalCoords(CAMERA_DISTANCE, POLAR, pose.azimuth)
    .toArray();

  return {
    yard,
    zoom,
    offset,
    camera,
    azimuth: pose.azimuth,
    plateWidth: pose.plateWidth,
    platesBelow: platesBelow(yard, pose),
  };
}

type YardProps = {
  layout: ArchitectureLayout;
  progress: MotionValue<number>;
  highlighted: string[];
  labels: HTMLElement;
};

function Yard({ layout, progress, highlighted, labels }: YardProps) {
  const palette = usePalette();
  const reduceMotion = useReducedMotion();
  const invalidate = useThree((state) => state.invalidate);
  const clock = useThree((state) => state.clock);
  const width = useThree((state) => state.size.width);
  const height = useThree((state) => state.size.height);
  const lettering = useMemo(() => plateLettering(labels), [labels]);
  const frame = useMemo(
    () => frameYard(layout, { width, height }, lettering),
    [layout, width, height, lettering],
  );
  const tracks = useMemo(
    () => frame.yard.edges.map((edge) => ({ edge, curve: trackCurve(edge.points) })),
    [frame],
  );
  const scrolled = () => (reduceMotion ? RESTING_PROGRESS : progress.get());
  const running = () => (reduceMotion ? RESTING_PROGRESS : (clock.elapsedTime / RUN_SECONDS) % 1);

  useMotionValueEvent(progress, "change", () => {
    if (!reduceMotion) invalidate();
  });

  return (
    <>
      <OrthographicCamera
        makeDefault
        position={frame.camera}
        zoom={frame.zoom}
        near={0.1}
        far={CAMERA_DISTANCE * 2}
      />
      <OrbitControls
        makeDefault
        enableZoom={false}
        enablePan={false}
        enableDamping={!reduceMotion}
        minPolarAngle={0.5}
        maxPolarAngle={1.25}
        minAzimuthAngle={frame.azimuth - ORBIT_REACH}
        maxAzimuthAngle={frame.azimuth + ORBIT_REACH}
      />
      <group position={frame.offset}>
        <Slab nodes={frame.yard.nodes} palette={palette} />
        {tracks.map(({ edge, curve }) => {
          const tone = highlightTone(highlighted, edge.from, edge.to);
          const tones = toned(palette, tone);
          const { cars, dash } = sceneTracks[edge.kind];
          const lit = tone === "lit";
          return (
            <Fragment key={`${edge.from}-${edge.to}-${edge.kind}`}>
              <Track curve={curve} dash={dash} tones={tones} />
              <Train
                curve={curve}
                cars={lit ? Math.max(1, cars) : cars}
                progress={lit ? running : scrolled}
                color={tones.track}
                palette={palette}
              />
            </Fragment>
          );
        })}
        {frame.yard.nodes.map((node) => (
          <NodeModel
            key={node.id}
            node={node}
            palette={palette}
            tone={highlightTone(highlighted, node.id)}
            labels={labels}
            plateWidth={frame.plateWidth}
            plateBelow={frame.platesBelow.has(node.id)}
          />
        ))}
      </group>
    </>
  );
}

// Reports the canvas's first frame once, so the drawing can hold the frame until then.
function FirstFrame({ onDrawn }: { onDrawn: () => void }) {
  const reported = useRef(false);
  useFrame(() => {
    if (reported.current) return;
    reported.current = true;
    onDrawn();
  });
  return null;
}

type Props = {
  architecture: Architecture;
  title: string;
  progress: MotionValue<number>;
  highlighted: string[];
  drawn: boolean;
  onDrawn: () => void;
};

export function ArchitectureScene({
  architecture,
  title,
  progress,
  highlighted,
  drawn,
  onDrawn,
}: Props) {
  const layout = layoutArchitecture(architecture);
  const reduceMotion = useReducedMotion();
  const trainRuns = highlighted.length > 0 && !reduceMotion;
  // Labels mount straight into their own layer: drei re-creates them when the canvas connects its events, which can leave one empty.
  const [labels, setLabels] = useState<HTMLDivElement | null>(null);

  return (
    <figure className={cn("flex flex-col gap-5", crossFade, !drawn && "invisible opacity-0")}>
      <div
        data-testid="architecture-scene"
        data-drawn={drawn || undefined}
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a canvas and its label layer cannot live in an img element
        role="img"
        aria-label={`${site.labels.architectureScene}: ${title}`}
        style={{ minHeight: frameMinHeight(layout) }}
        className={cn(
          "relative isolate cursor-grab overflow-hidden bg-board active:cursor-grabbing",
          architectureFrame,
        )}
      >
        {/* Orbit controls claim every touch; vertical swipes stay with the page so it still scrolls. */}
        {labels && (
          <Canvas
            flat
            frameloop={trainRuns ? "always" : "demand"}
            dpr={[1, 2]}
            className="touch-pan-y!"
          >
            <FirstFrame onDrawn={onDrawn} />
            <ambientLight intensity={1.1} />
            <directionalLight position={[-4, 14, 6]} intensity={2.4} />
            <Yard layout={layout} progress={progress} highlighted={highlighted} labels={labels} />
          </Canvas>
        )}
        <div
          ref={setLabels}
          data-testid="scene-labels"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 font-sign text-sm leading-tight tracking-[0.04em] uppercase"
        />
      </div>
      <ArchitectureCaption layout={layout} view="scene" />
    </figure>
  );
}
