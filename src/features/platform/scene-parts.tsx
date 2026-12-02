import { Edges, Html, Instance, Instances, Line } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef, type ReactNode } from "react";
import {
  CurvePath,
  LineCurve3,
  QuadraticBezierCurve3,
  Vector3,
  type Curve,
  type Group,
} from "three";
import { cn } from "@/lib/cn";
import { sceneTracks, type HighlightTone } from "./architecture-drawing";
import type { ArchitectureLayout } from "./layout-architecture";

type PlacedNode = ArchitectureLayout["nodes"][number];
type NodeKind = PlacedNode["kind"];
type EdgeKind = ArchitectureLayout["edges"][number]["kind"];
type Point = ArchitectureLayout["edges"][number]["points"][number];
type Box = [number, number, number];

const NODE_WIDTH = 3;
const NODE_DEPTH = 1.6;
const RAIL_HEIGHT = 0.06;
const GAUGE = 0.18;
const SLEEPER_STEP = 0.32;
const CORNER_RADIUS = 0.7;
const CAR_LENGTH = 0.8;
const CAR_GAP = 0.95;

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

const tonedPalettes = {
  plain: (palette: Palette) => palette,
  lit: (palette: Palette) => ({ ...palette, ink: palette.line, dim: palette.line }),
  back: (palette: Palette) => ({
    ...palette,
    flap: palette.board,
    flapEdge: palette.flap,
    ink: palette.flapEdge,
    dim: palette.flapEdge,
    line: palette.flapEdge,
  }),
} satisfies Record<HighlightTone, (palette: Palette) => Palette>;

export function tonedPalette(palette: Palette, tone: HighlightTone): Palette {
  return tonedPalettes[tone](palette);
}

const plateTones = {
  plain: "border-flap-edge bg-flap text-ink",
  lit: "border-(--line) bg-(--line) text-board",
  back: "border-flap-edge bg-flap text-ink opacity-30",
} satisfies Record<HighlightTone, string>;

function Body({
  size,
  position,
  color,
  edge,
}: {
  size: Box;
  position: Box;
  color: string;
  edge?: string;
}) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshLambertMaterial color={color} />
      {edge && <Edges color={edge} />}
    </mesh>
  );
}

function Platform({ palette }: { palette: Palette }) {
  return (
    <>
      <Body
        size={[NODE_WIDTH, 0.3, NODE_DEPTH]}
        position={[0, 0.15, 0]}
        color={palette.flap}
        edge={palette.dim}
      />
      <Body
        size={[NODE_WIDTH, 0.06, 0.14]}
        position={[0, 0.33, NODE_DEPTH / 2 - 0.07]}
        color={palette.ink}
      />
    </>
  );
}

function Station({ palette }: { palette: Palette }) {
  return (
    <>
      <Body
        size={[NODE_WIDTH - 0.2, 0.8, NODE_DEPTH - 0.2]}
        position={[0, 0.4, 0]}
        color={palette.flap}
        edge={palette.ink}
      />
      <Body
        size={[NODE_WIDTH + 0.1, 0.1, NODE_DEPTH + 0.1]}
        position={[0, 0.85, 0]}
        color={palette.flapEdge}
        edge={palette.dim}
      />
    </>
  );
}

// Parked wagons on a short spur: messages waiting their turn.
function Siding({ palette }: { palette: Palette }) {
  return (
    <>
      <Body
        size={[NODE_WIDTH, 0.08, NODE_DEPTH - 0.2]}
        position={[0, 0.04, 0]}
        color={palette.flapEdge}
      />
      {[-0.3, 0.3].map((z) => (
        <Body key={z} size={[NODE_WIDTH, 0.05, 0.06]} position={[0, 0.1, z]} color={palette.dim} />
      ))}
      {[-0.95, 0, 0.95].map((x) => (
        <Body
          key={x}
          size={[0.8, 0.4, 0.7]}
          position={[x, 0.33, 0]}
          color={palette.flap}
          edge={palette.dim}
        />
      ))}
    </>
  );
}

function Depot({ palette }: { palette: Palette }) {
  return (
    <>
      <Body
        size={[NODE_WIDTH - 0.2, 0.6, NODE_DEPTH - 0.2]}
        position={[0, 0.3, 0]}
        color={palette.flap}
        edge={palette.ink}
      />
      {/* A three-sided cylinder lying along x, apex up, is a gable roof. */}
      <mesh position={[0, 0.98, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.75, 0.75, NODE_WIDTH, 3, 1, false, Math.PI / 2]} />
        <meshLambertMaterial color={palette.flapEdge} flatShading />
        <Edges color={palette.dim} />
      </mesh>
    </>
  );
}

function Signal({ palette }: { palette: Palette }) {
  return (
    <>
      <Body
        size={[NODE_WIDTH, 0.06, NODE_DEPTH]}
        position={[0, 0.03, 0]}
        color={palette.flapEdge}
      />
      {[-1.3, 1.3].map((x) => (
        <Body key={x} size={[0.1, 1.2, 0.1]} position={[x, 0.6, 0]} color={palette.dim} />
      ))}
      <Body size={[2.8, 0.12, 0.12]} position={[0, 1.2, 0]} color={palette.dim} />
      {[-0.5, 0.5].map((x) => (
        <group key={x} position={[x, 0.94, 0]}>
          <Body
            size={[0.34, 0.4, 0.18]}
            position={[0, 0, 0]}
            color={palette.flap}
            edge={palette.dim}
          />
          <mesh position={[0, 0.06, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.09, 0.09, 0.03, 8]} />
            <meshLambertMaterial color={palette.dim} flatShading />
          </mesh>
        </group>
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
} satisfies Record<NodeKind, { Part: (props: { palette: Palette }) => ReactNode; height: number }>;

// Below this width a plate drops to the smaller lettering so a long name still wraps into few lines.
const ROOMY_PLATE = 100;

export function NodeModel({
  node,
  palette,
  tone,
  labels,
  plateWidth,
}: {
  node: PlacedNode;
  palette: Palette;
  tone: HighlightTone;
  labels: HTMLElement;
  plateWidth: number;
}) {
  const { Part, height } = parts[node.kind];

  return (
    <group position={[node.x, 0, node.z]}>
      <Part palette={tonedPalette(palette, tone)} />
      {/* The plate stands just above the roof, so the building stays in view below it. */}
      <Html
        position={[0, height, 0]}
        style={{ transform: "translate(-50%, -100%)" }}
        portal={{ current: labels }}
        pointerEvents="none"
        zIndexRange={[100, 0]}
        className="pb-1"
      >
        <span
          style={{ maxWidth: plateWidth }}
          className={cn(
            "block w-max rounded-sm border py-0.5 text-center font-sign uppercase transition-[opacity,background-color,border-color,color] duration-(--motion-quick) ease-out",
            plateWidth < ROOMY_PLATE
              ? "px-0.5 text-xs leading-none"
              : "px-1.5 text-sm leading-tight tracking-[0.04em]",
            plateTones[tone],
          )}
        >
          {node.label}
        </span>
      </Html>
    </group>
  );
}

const atRailHeight = ([x, , z]: Point) => new Vector3(x, RAIL_HEIGHT, z);

// Straight runs joined by rounded corners; a corner never takes more than half of either run.
export function trackCurve(points: Point[]): CurvePath<Vector3> {
  const path = new CurvePath<Vector3>();
  const corners = points.map(atRailHeight);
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

function railsAndSleepers(curve: Curve<Vector3>) {
  const length = curve.getLength();
  const railSteps = Math.ceil(length / 0.15);
  const rail = (side: number) =>
    Array.from({ length: railSteps + 1 }, (_, step) => {
      const u = step / railSteps;
      const tangent = curve.getTangentAt(u);
      const across = new Vector3(-tangent.z, 0, tangent.x).multiplyScalar((side * GAUGE) / 2);
      return curve.getPointAt(u).add(across);
    });
  const sleeperCount = Math.floor(length / SLEEPER_STEP);
  const sleepers = Array.from({ length: sleeperCount }, (_, index) => {
    const u = (index + 0.5) / sleeperCount;
    const position = curve.getPointAt(u).setY(RAIL_HEIGHT / 2);
    return { position, angle: heading(curve.getTangentAt(u)) };
  });
  return { rails: [rail(-1), rail(1)], sleepers };
}

export function Track({
  curve,
  kind,
  palette,
}: {
  curve: Curve<Vector3>;
  kind: EdgeKind;
  palette: Palette;
}) {
  const { rails, sleepers } = useMemo(() => railsAndSleepers(curve), [curve]);

  return (
    <>
      {rails.map((rail, index) => (
        <Line key={index} points={rail} color={palette[sceneTracks[kind].rail]} lineWidth={1.5} />
      ))}
      <Instances limit={sleepers.length} frames={1}>
        <boxGeometry args={[0.08, 0.04, GAUGE + 0.14]} />
        <meshLambertMaterial color={palette.flapEdge} />
        {sleepers.map(({ position, angle }, index) => (
          <Instance key={index} position={position} rotation={[0, angle, 0]} />
        ))}
      </Instances>
    </>
  );
}

// Trains leave one building's wall and stop at the next one's instead of running through their middles.
export function alongTrack(curve: Curve<Vector3>, progress: number, carsBehind: number): number {
  const length = curve.getLength();
  const start = NODE_WIDTH / 2 / length;
  const end = 1 - start;
  return Math.max(0, start + (end - start) * progress - (carsBehind * CAR_GAP) / length);
}

function Car({
  curve,
  progress,
  carsBehind,
  palette,
}: {
  curve: Curve<Vector3>;
  progress: () => number;
  carsBehind: number;
  palette: Palette;
}) {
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
        color={palette.line}
        edge={palette.board}
      />
      {carsBehind === 0 && (
        <Body
          size={[0.05, 0.12, 0.24]}
          position={[CAR_LENGTH / 2 + 0.02, 0.22, 0]}
          color={palette.ink}
        />
      )}
    </group>
  );
}

export function Train({
  curve,
  cars,
  progress,
  palette,
}: {
  curve: Curve<Vector3>;
  cars: number;
  progress: () => number;
  palette: Palette;
}) {
  return Array.from({ length: cars }, (_, carsBehind) => (
    <Car
      key={carsBehind}
      curve={curve}
      progress={progress}
      carsBehind={carsBehind}
      palette={palette}
    />
  ));
}
