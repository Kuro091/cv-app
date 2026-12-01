import { Edges, Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type ReactNode } from "react";
import { CurvePath, LineCurve3, MathUtils, Vector3, type Group } from "three";
import type { ArchitectureLayout } from "./layout-architecture";

type PlacedNode = ArchitectureLayout["nodes"][number];
type NodeKind = PlacedNode["kind"];
type EdgeKind = ArchitectureLayout["edges"][number]["kind"];
type Point = ArchitectureLayout["edges"][number]["points"][number];

const NODE_HALF_WIDTH = 1.2;
const RAIL_HEIGHT = 0.06;
const CAR_LENGTH = 0.55;
const CAR_GAP = 0.68;

// three.js cannot read CSS variables, so the board palette is copied from the tokens on :root.
export function usePalette() {
  return useMemo(() => {
    const style = getComputedStyle(document.documentElement);
    const read = (token: string) => style.getPropertyValue(`--color-${token}`).trim();
    return {
      board: read("board"),
      flap: read("flap"),
      flapEdge: read("flap-edge"),
      ink: read("ink"),
      amber: read("amber"),
      dim: read("dim"),
    };
  }, []);
}

type Palette = ReturnType<typeof usePalette>;

function Body({
  size,
  position,
  color,
  edge,
}: {
  size: [number, number, number];
  position: [number, number, number];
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
        size={[2.4, 0.3, 1.4]}
        position={[0, 0.15, 0]}
        color={palette.flap}
        edge={palette.dim}
      />
      <Body size={[2.4, 0.06, 0.14]} position={[0, 0.33, 0.63]} color={palette.ink} />
    </>
  );
}

function Station({ palette }: { palette: Palette }) {
  return (
    <>
      <Body
        size={[2.2, 0.9, 1.2]}
        position={[0, 0.45, 0]}
        color={palette.flap}
        edge={palette.ink}
      />
      <Body
        size={[2.5, 0.12, 1.5]}
        position={[0, 0.96, 0]}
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
      <Body size={[2.4, 0.08, 1.2]} position={[0, 0.04, 0]} color={palette.flapEdge} />
      {[-0.3, 0.3].map((z) => (
        <Body key={z} size={[2.4, 0.05, 0.06]} position={[0, 0.1, z]} color={palette.dim} />
      ))}
      {[-0.78, 0, 0.78].map((x) => (
        <Body
          key={x}
          size={[0.62, 0.38, 0.6]}
          position={[x, 0.32, 0]}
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
        size={[2.2, 0.7, 1.2]}
        position={[0, 0.35, 0]}
        color={palette.flap}
        edge={palette.ink}
      />
      {/* A three-sided cylinder lying along x, apex up, is a gable roof. */}
      <mesh position={[0, 1.05, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.8, 0.8, 2.4, 3, 1, false, Math.PI / 2]} />
        <meshLambertMaterial color={palette.flapEdge} />
        <Edges color={palette.dim} />
      </mesh>
    </>
  );
}

function Signal({ palette }: { palette: Palette }) {
  return (
    <>
      <Body size={[2.4, 0.06, 1.4]} position={[0, 0.03, 0]} color={palette.flapEdge} />
      {[-1, 1].map((x) => (
        <Body key={x} size={[0.1, 1.5, 0.1]} position={[x, 0.75, 0]} color={palette.dim} />
      ))}
      <Body size={[2.2, 0.14, 0.14]} position={[0, 1.5, 0]} color={palette.dim} />
      {[-0.45, 0.45].map((x) => (
        <group key={x} position={[x, 1.2, 0]}>
          <Body
            size={[0.34, 0.46, 0.18]}
            position={[0, 0, 0]}
            color={palette.flap}
            edge={palette.dim}
          />
          <mesh position={[0, 0.08, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.09, 0.09, 0.03, 8]} />
            <meshBasicMaterial color={palette.dim} />
          </mesh>
        </group>
      ))}
    </>
  );
}

const parts = {
  client: { Part: Platform, height: 0.4 },
  service: { Part: Station, height: 1.05 },
  queue: { Part: Siding, height: 0.55 },
  store: { Part: Depot, height: 1.45 },
  external: { Part: Signal, height: 1.6 },
} satisfies Record<NodeKind, { Part: (props: { palette: Palette }) => ReactNode; height: number }>;

export function NodeModel({
  node,
  palette,
  labels,
}: {
  node: PlacedNode;
  palette: Palette;
  labels: HTMLElement;
}) {
  const { Part, height } = parts[node.kind];

  return (
    <group position={[node.x, 0, node.z]}>
      <Part palette={palette} />
      <Html
        position={[0, height, 0]}
        center
        portal={{ current: labels }}
        pointerEvents="none"
        zIndexRange={[100, 0]}
        className="w-max max-w-20 rounded-sm border border-flap-edge bg-flap px-1.5 py-0.5 text-center font-sign text-xs leading-tight tracking-[0.04em] text-ink uppercase md:max-w-36 md:text-sm"
      >
        {node.label}
      </Html>
    </group>
  );
}

export function trackCurve(points: Point[]): CurvePath<Vector3> {
  const path = new CurvePath<Vector3>();
  points.slice(1).forEach((point, index) => {
    const [fromX, , fromZ] = points[index];
    const [toX, , toZ] = point;
    path.add(
      new LineCurve3(new Vector3(fromX, RAIL_HEIGHT, fromZ), new Vector3(toX, RAIL_HEIGHT, toZ)),
    );
  });
  return path;
}

const trackRadius = { request: 0.03, message: 0.045, stream: 0.06 } satisfies Record<
  EdgeKind,
  number
>;

export function Track({
  curve,
  kind,
  palette,
}: {
  curve: CurvePath<Vector3>;
  kind: EdgeKind;
  palette: Palette;
}) {
  // Enough segments that a tube keeps its corners square.
  const segments = Math.ceil(curve.getLength() * 12);

  return (
    <mesh>
      <tubeGeometry args={[curve, segments, trackRadius[kind], 6, false]} />
      <meshLambertMaterial color={palette.dim} />
    </mesh>
  );
}

// Trains leave one building's wall and stop at the next one's instead of running through their middles.
function alongTrack(curve: CurvePath<Vector3>, progress: number, carsBehind: number): number {
  const length = curve.getLength();
  const start = NODE_HALF_WIDTH / length;
  const end = 1 - start;
  return MathUtils.clamp(start + (end - start) * progress - (carsBehind * CAR_GAP) / length, 0, 1);
}

function Car({
  curve,
  progress,
  carsBehind,
  palette,
}: {
  curve: CurvePath<Vector3>;
  progress: () => number;
  carsBehind: number;
  palette: Palette;
}) {
  const ref = useRef<Group>(null);

  useFrame(() => {
    const car = ref.current;
    if (!car) return;
    const t = alongTrack(curve, progress(), carsBehind);
    const tangent = curve.getTangentAt(t);
    car.position.copy(curve.getPointAt(t));
    car.rotation.y = Math.atan2(-tangent.z, tangent.x);
  });

  return (
    <group ref={ref}>
      <Body
        size={[CAR_LENGTH, 0.24, 0.28]}
        position={[0, 0.2, 0]}
        color={palette.ink}
        edge={palette.board}
      />
      {carsBehind === 0 && (
        <Body
          size={[0.05, 0.1, 0.22]}
          position={[CAR_LENGTH / 2 + 0.02, 0.22, 0]}
          color={palette.amber}
        />
      )}
    </group>
  );
}

const carsPerTrain = { message: 1, stream: 2 } as const;

export function Train({
  curve,
  kind,
  progress,
  palette,
}: {
  curve: CurvePath<Vector3>;
  kind: keyof typeof carsPerTrain;
  progress: () => number;
  palette: Palette;
}) {
  return Array.from({ length: carsPerTrain[kind] }, (_, carsBehind) => (
    <Car
      key={carsBehind}
      curve={curve}
      progress={progress}
      carsBehind={carsBehind}
      palette={palette}
    />
  ));
}
