import { OrbitControls, OrthographicCamera } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { clamp, useMotionValueEvent, useReducedMotion, type MotionValue } from "motion/react";
import { Fragment, use, useMemo, useState } from "react";
import { Vector3, type Curve } from "three";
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
import {
  layoutArchitecture,
  type ArchitectureLayout,
  type PlacedNode,
  type Point,
} from "./layout-architecture";
import {
  CORGI_BOX,
  CorgiGuide,
  NODE_DEPTH,
  NODE_WIDTH,
  NodeModel,
  SLAB_HEIGHT,
  Slab,
  Track,
  Train,
  corgiAlong,
  nodeHeight,
  plateAnchor,
  plateLettering,
  plateSize,
  type Lettering,
  slabBounds,
  toned,
  trackCurve,
  usePalette,
} from "./scene-parts";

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
const GROWTHS = [1, 1.25, 1.5, 2, 3, 4];
// Trains stop halfway along their tracks when motion is reduced.
const RESTING_PROGRESS = 0.5;
const RUN_SECONDS = 2.4;
const PLATE_RANGE = [76, 160] as const;
const PLATE_SHARE = 0.6;
const FIT_MARGIN = 1.03;
// Plates aim wider apart than the 8px the page keeps, so rounding on screen never closes the gap.
const PLATE_GAP = 10;
const BUILDING_GAP = 2;
// Within this share of the canvas, the yard counts as filling it.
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

// A point on screen in world units, with a box around it in pixels that keeps its size whatever the zoom.
type Extent = { at: [number, number]; left: number; right: number; bottom: number; top: number };

const pointExtent = (at: [number, number]): Extent => ({
  at,
  left: 0,
  right: 0,
  bottom: 0,
  top: 0,
});

type Plate = { width: number; height: number };

type Pose = {
  swap: boolean;
  azimuth: number;
  stagger: boolean;
  growth: number;
  plateWidth: number;
  plates: Plate[];
};

// Staggered plates alternate lane by lane: one above its roof, the next below its building's front.
function platesBelow(yard: ArchitectureLayout, { stagger }: Pose): Set<string> {
  if (!stagger) return new Set();
  const lanes = [...new Set(yard.nodes.map((node) => node.x))].toSorted((a, b) => a - b);
  return new Set(
    yard.nodes.filter((node) => lanes.indexOf(node.x) % 2 === 1).map((node) => node.id),
  );
}

function plateExtents(yard: ArchitectureLayout, pose: Pose): Extent[] {
  const below = platesBelow(yard, pose);
  return yard.nodes.map((node, index) => {
    const { width, height } = pose.plates[index];
    const hangs = below.has(node.id);
    const [across, up, down] = plateAnchor(node.kind, hangs);
    return {
      at: project([node.x + across, up, node.z + down], pose.azimuth),
      left: -width / 2,
      right: width / 2,
      bottom: hangs ? -height : 0,
      top: hangs ? 0 : height,
    };
  });
}

const corners = (node: PlacedNode, heights: number[]): Point[] =>
  [-1, 1].flatMap((side) =>
    [-1, 1].flatMap((end) =>
      heights.map((y): Point => [
        node.x + (side * NODE_WIDTH) / 2,
        y,
        node.z + (end * NODE_DEPTH) / 2,
      ]),
    ),
  );

// The slab, every roof and every name plate; the slab's ground holds every building's foot.
function extentsOf(yard: ArchitectureLayout, pose: Pose): Extent[] {
  const point = (at: Point) => pointExtent(project(at, pose.azimuth));
  const slab = slabBounds(yard.nodes);
  const slabCorners = [slab.left, slab.right].flatMap((x) =>
    [slab.back, slab.front].flatMap((z) => [0, -SLAB_HEIGHT].map((y) => point([x, y, z]))),
  );
  const roofs = yard.nodes.flatMap((node) => corners(node, [nodeHeight(node.kind)]).map(point));
  return [...slabCorners, ...roofs, ...plateExtents(yard, pose)];
}

const placed = ({ at, left, right, bottom, top }: Extent, zoom: number) => ({
  left: at[0] * zoom + left,
  right: at[0] * zoom + right,
  bottom: at[1] * zoom + bottom,
  top: at[1] * zoom + top,
});

type Box = ReturnType<typeof placed>;

function pixelBounds(extents: Extent[], zoom: number): Box {
  const boxes = extents.map((item) => placed(item, zoom));
  return {
    left: Math.min(...boxes.map((box) => box.left)),
    right: Math.max(...boxes.map((box) => box.right)),
    bottom: Math.min(...boxes.map((box) => box.bottom)),
    top: Math.max(...boxes.map((box) => box.top)),
  };
}

// Along one axis each extent spans at × zoom plus its pixel offsets; every pair must fit in the room, which bounds the zoom directly.
function axisZoom(spans: { at: number; low: number; high: number }[], room: number): number {
  return Math.min(
    ...spans.flatMap((far) =>
      spans
        .filter((near) => far.at > near.at)
        .map((near) => (room - far.high + near.low) / (far.at - near.at)),
    ),
  );
}

// The largest zoom whose slab, roofs and plates fit the canvas, and the pixel point to centre on.
function fit(extents: Extent[], size: Size) {
  const zoom = Math.min(
    axisZoom(
      extents.map(({ at, left, right }) => ({ at: at[0], low: left, high: right })),
      size.width / FIT_MARGIN,
    ),
    axisZoom(
      extents.map(({ at, bottom, top }) => ({ at: at[1], low: bottom, high: top })),
      size.height / FIT_MARGIN,
    ),
  );
  const bounds = pixelBounds(extents, zoom);
  return {
    zoom,
    center: [(bounds.left + bounds.right) / 2, (bounds.bottom + bounds.top) / 2],
    fillsWidth: (bounds.right - bounds.left) * FIT_MARGIN > size.width * FILLED,
  };
}

// Grown, the yard spreads along whichever way the frame leaves room, which moves crowded plates apart.
function grownYard(layout: ArchitectureLayout, size: Size, pose: Pose) {
  const framed = (spread: Spread) => {
    const yard = arrange(layout, pose.swap, spread);
    return { yard, ...fit(extentsOf(yard, pose), size) };
  };
  const least = framed(LEAST_SPREAD);
  if (pose.growth === 1) return least;
  return framed(
    least.fillsWidth === pose.swap
      ? { ...LEAST_SPREAD, column: LEAST_SPREAD.column * pose.growth }
      : { ...LEAST_SPREAD, row: LEAST_SPREAD.row * pose.growth },
  );
}

const placedPlates = (yard: ArchitectureLayout, pose: Pose, zoom: number) =>
  plateExtents(yard, pose).map((plate) => placed(plate, zoom));

const gapBetween = (a: Box, b: Box) =>
  Math.max(a.left - b.right, b.left - a.right, a.bottom - b.top, b.bottom - a.top);

// How far plates keep clear of each other, and of buildings not their own, beyond what each needs, in pixels.
function clearance(yard: ArchitectureLayout, zoom: number, pose: Pose) {
  const plates = placedPlates(yard, pose, zoom);
  const buildings = yard.nodes.map((node) =>
    pixelBounds(
      corners(node, [0, nodeHeight(node.kind)]).map((at) => pointExtent(project(at, pose.azimuth))),
      zoom,
    ),
  );
  const pairs = plates.flatMap((plate, index) =>
    plates.slice(index + 1).map((other) => gapBetween(plate, other)),
  );
  const overBuildings = plates.flatMap((plate, index) =>
    buildings
      .filter((_, building) => building !== index)
      .map((building) => gapBetween(plate, building)),
  );
  return {
    plates: Math.min(...pairs) - PLATE_GAP,
    buildings: Math.min(...overBuildings) - BUILDING_GAP,
  };
}

type Clearance = ReturnType<typeof clearance>;

const clears = ({ plates, buildings }: Clearance) => plates >= 0 && buildings >= 0;

// Plates apart matter first; then plates clear of other buildings.
const roomier = (a: Clearance, b: Clearance) =>
  Math.min(a.plates, 0) - Math.min(b.plates, 0) || a.buildings - b.buildings;

export function frameYard(layout: ArchitectureLayout, size: Size, lettering: Lettering) {
  const tall = size.width < size.height * NEAR_SQUARE;
  const lanesAcross = (swap: boolean) =>
    new Set(layout.nodes.map((node) => (swap ? node.z : node.x))).size;
  // A tall canvas first lays the yard with the fewest plates side by side; a wide one first keeps its columns across.
  const wideYard =
    extent(layout.nodes.map((node) => node.x)) > extent(layout.nodes.map((node) => node.z));
  const swaps = tall
    ? [wideYard, !wideYard].toSorted((a, b) => lanesAcross(a) - lanesAcross(b))
    : [false, true];
  // Plates side by side share the canvas's own width, whatever the window; each is measured once.
  const lanes = swaps.map((swap) => {
    const plateWidth = clamp(
      PLATE_RANGE[0],
      PLATE_RANGE[1],
      (size.width / lanesAcross(swap)) * PLATE_SHARE,
    );
    const plates = layout.nodes.map((node) => plateSize(node.label, plateWidth, lettering));
    return { swap, plateWidth, plates };
  });
  const turn = tall ? TURNS.tall : TURNS.wide;
  // The yard turns to show its buildings' sides, less where plates crowd, and faces straight on only where no turn keeps them apart.
  const views = [
    { azimuth: turn, stagger: false },
    { azimuth: turn / 2, stagger: false },
    { azimuth: 0, stagger: false },
    { azimuth: 0, stagger: true },
  ];
  // The yard grows only as far as its plates need, so it fills its frame by its own shape.
  const poses = views.flatMap((view) =>
    GROWTHS.flatMap((growth) => lanes.map((lane) => ({ ...view, ...lane, growth }))),
  );
  const framed = (pose: (typeof poses)[number]) => {
    const grown = grownYard(layout, size, pose);
    return { pose, ...grown, clearance: clearance(grown.yard, grown.zoom, pose) };
  };
  let framing = framed(poses[0]);
  for (const pose of poses.slice(1)) {
    if (clears(framing.clearance)) break;
    const candidate = framed(pose);
    if (roomier(candidate.clearance, framing.clearance) > 0) framing = candidate;
  }
  const { pose, yard, zoom, center } = framing;
  const plates = placedPlates(yard, pose, zoom);
  const below = platesBelow(yard, pose);
  // The slab reaches far enough forward to carry the plates hanging below the front row.
  const hang = Math.max(
    0,
    ...pose.plates
      .filter((_, index) => below.has(yard.nodes[index].id))
      .map((plate) => plate.height),
  );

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
    platesBelow: below,
    plates,
    slabFront: hang / (zoom * Math.cos(POLAR)),
    clearance: framing.clearance,
  };
}

// The corgi guides visitors along the first track from a screen to the service behind it.
export function corgiTrackOf({ nodes, edges }: ArchitectureLayout): number {
  const kinds = new Map(nodes.map((node) => [node.id, node.kind]));
  return edges.findIndex(
    (edge) => kinds.get(edge.from) === "client" && kinds.get(edge.to) === "service",
  );
}

type Frame = ReturnType<typeof frameYard>;

const CORGI_STEP = 0.05;
// Halfway first, then a step further out each way, short of either end.
const CORGI_STOPS = Array.from(
  { length: 19 },
  (_, index) => 0.5 + Math.ceil(index / 2) * CORGI_STEP * (index % 2 === 1 ? -1 : 1),
);

// Pixels to a body length the corgi keeps as the yard shrinks, so a yard seen from far off, as on a phone, still shows it.
const CORGI_LEAST_PIXELS = 18;
// Smaller than every building, in world units to a body length.
const CORGI_SCALE = 0.7;

// How far the corgi at a stop and size keeps clear of every plate, in pixels; below zero a plate covers it.
function corgiRoom(
  { plates, zoom, azimuth }: Frame,
  curve: Curve<Vector3>,
  stop: number,
  scale: number,
) {
  const { back, front, side, height } = CORGI_BOX;
  const along = corgiAlong(curve, stop);
  const foot = curve.getPointAt(along);
  const ahead = curve.getTangentAt(along).normalize();
  const reach = [back, front].flatMap((x) =>
    [-side, side].flatMap((z) =>
      [0, height].map((y): Point => [
        foot.x + scale * (x * ahead.x - z * ahead.z),
        foot.y + scale * y,
        foot.z + scale * (x * ahead.z + z * ahead.x),
      ]),
    ),
  );
  const corgi = pixelBounds(
    reach.map((at) => pointExtent(project(at, azimuth))),
    zoom,
  );
  return Math.min(0, ...plates.map((plate) => gapBetween(plate, corgi)));
}

// The corgi's size: it shrinks with the yard, down to the least size a far-off yard still shows.
const usualPixels = (zoom: number) => Math.max(CORGI_SCALE * zoom, CORGI_LEAST_PIXELS);

// The first of the stops that plates cover least, at a size in pixels to a body length.
function poseAt(frame: Frame, curve: Curve<Vector3>, stops: number[], pixels: number) {
  const scale = pixels / frame.zoom;
  const rooms = stops.map((stop) => corgiRoom(frame, curve, stop, scale));
  const room = Math.max(...rooms);
  return { stop: stops[rooms.indexOf(room)], room, scale };
}

// The same, at the largest size up to the usual one at which a stop is clear of every plate.
function clearestPose(frame: Frame, curve: Curve<Vector3>, stops: number[]) {
  const usual = usualPixels(frame.zoom);
  const sizes = Array.from({ length: Math.ceil(usual) }, (_, step) => usual - step);
  for (const pixels of sizes) {
    const pose = poseAt(frame, curve, stops, pixels);
    if (pose.room === 0) return pose;
  }
  return poseAt(frame, curve, stops, usual);
}

// Where the corgi rests with motion reduced, nearest halfway.
export const corgiRest = (frame: Frame, curve: Curve<Vector3>) =>
  clearestPose(frame, curve, CORGI_STOPS);

// From the start of its track onward, short of the far end.
const CORGI_STARTS = Array.from(
  { length: Math.round(1 / CORGI_STEP) },
  (_, index) => index * CORGI_STEP,
);

// Where the trotting corgi stands before any scroll: the first start least covered, at its usual size, which it keeps as it trots.
export const corgiStart = (frame: Frame, curve: Curve<Vector3>) =>
  poseAt(frame, curve, CORGI_STARTS, usualPixels(frame.zoom));

type YardProps = {
  layout: ArchitectureLayout;
  corgiTrack: number;
  progress: MotionValue<number>;
  highlighted: string[];
  labels: HTMLElement;
};

function Yard({ layout, corgiTrack, progress, highlighted, labels }: YardProps) {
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
  const corgiCurve = corgiTrack >= 0 ? tracks[corgiTrack].curve : undefined;
  // Still, the corgi shrinks as far as it must to rest clear of the plates; trotting, it keeps its size. Found once per framing.
  const corgiPose = useMemo(() => {
    if (!corgiCurve) return undefined;
    if (reduceMotion) return { curve: corgiCurve, still: true, ...corgiRest(frame, corgiCurve) };
    return { curve: corgiCurve, still: false, ...corgiStart(frame, corgiCurve) };
  }, [corgiCurve, reduceMotion, frame]);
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
        <Slab nodes={frame.yard.nodes} front={frame.slabFront} palette={palette} />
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
        {corgiPose && <CorgiGuide pose={corgiPose} progress={progress} palette={palette} />}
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

// Reports the canvas's first frame, so the drawing can hold the frame until then.
function FirstFrame({ onDrawn }: { onDrawn: () => void }) {
  useFrame(onDrawn);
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
  // Plates are measured in the board's lettering, so the scene waits for its fonts.
  use(document.fonts.ready);
  // One layout for the scene's life, so the yard is framed once per canvas size, not on every render.
  const layout = useMemo(() => layoutArchitecture(architecture), [architecture]);
  const corgiTrack = corgiTrackOf(layout);
  const reduceMotion = useReducedMotion();
  const trainRuns = highlighted.length > 0 && !reduceMotion;
  // Labels mount straight into their own layer: drei re-creates them when the canvas connects its events, which can leave one empty.
  const [labels, setLabels] = useState<HTMLDivElement | null>(null);

  return (
    <figure className={cn("flex flex-col gap-5", crossFade, !drawn && "invisible opacity-0")}>
      <div
        data-testid="architecture-scene"
        data-drawn={drawn || undefined}
        data-corgi={corgiTrack >= 0 ? "on-track" : undefined}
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
            {!drawn && <FirstFrame onDrawn={onDrawn} />}
            <ambientLight intensity={1.1} />
            <directionalLight position={[-4, 14, 6]} intensity={2.4} />
            <Yard
              layout={layout}
              corgiTrack={corgiTrack}
              progress={progress}
              highlighted={highlighted}
              labels={labels}
            />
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
