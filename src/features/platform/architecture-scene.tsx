import { Bounds, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { clamp, useMotionValueEvent, useReducedMotion, type MotionValue } from "motion/react";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Architecture } from "@/content/schema";
import { site } from "@/content/site";
import { cn } from "@/lib/cn";
import {
  ArchitectureCaption,
  architectureFrame,
  crossFade,
  highlightTone,
  sceneTracks,
} from "./architecture-drawing";
import { layoutArchitecture, type ArchitectureLayout } from "./layout-architecture";
import { NodeModel, Track, Train, tonedPalette, trackCurve, usePalette } from "./scene-parts";

const POLAR = 1.05;
// A tall canvas looks down a little more steeply and spreads the yard wider, so neighbouring plates keep a gap.
const STEEP_POLAR = 0.85;
const TALL_STRETCH = 1.5;
// A canvas not clearly wider than tall, such as the column beside the decisions, is treated as tall.
const NEAR_SQUARE = 1.3;
// A wide canvas shows the yard turned a little, so buildings show their sides and rows their depth.
const YARD_TURN = -0.45;
const ORBIT_REACH = Math.PI / 4;
const CAMERA_DISTANCE = 80;
// The drawing's layout is spaced for flat boxes; buildings seen from an angle need wider rows.
const COLUMN_SPREAD = 1.5;
const ROW_SPREAD = 1.8;
// Trains stop halfway along their tracks when motion is reduced.
const RESTING_PROGRESS = 0.5;
const PLATE_RANGE = [56, 144] as const;
const PLATE_SHARE = 0.6;
// Bounds eases the camera into frame over this many seconds; framing should snap, not animate.
const SNAP = 0.001;

function spread(
  { nodes, edges }: ArchitectureLayout,
  columns: number,
  rows: number,
): ArchitectureLayout {
  return {
    nodes: nodes.map((node) => ({ ...node, x: node.x * columns, z: node.z * rows })),
    edges: edges.map((edge) => ({
      ...edge,
      points: edge.points.map(([x, y, z]) => [x * columns, y, z * rows]),
    })),
  };
}

const extent = (values: number[]) => Math.max(...values) - Math.min(...values);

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
  const tallCanvas = useThree((state) => state.size.width < state.size.height * NEAR_SQUARE);
  const canvasWidth = useThree((state) => state.size.width);
  const camera = useThree((state) => state.camera);
  const wideYard =
    extent(layout.nodes.map((node) => node.x)) > extent(layout.nodes.map((node) => node.z));
  // A wide yard in a tall canvas swaps its axes: columns run down the screen, rows still left to right.
  const swapAxes = tallCanvas && wideYard;
  const turn = swapAxes ? -Math.PI / 2 : tallCanvas ? 0 : YARD_TURN;
  const yard = useMemo(() => {
    const stretch = tallCanvas ? TALL_STRETCH : 1;
    return spread(layout, COLUMN_SPREAD * stretch, ROW_SPREAD * stretch);
  }, [layout, tallCanvas]);
  const tracks = useMemo(
    () => yard.edges.map((edge) => ({ edge, curve: trackCurve(edge.points) })),
    [yard],
  );
  // Plates side by side share the canvas's own width, whatever the window: a phone, or the column beside the decisions.
  const lanes = new Set(yard.nodes.map((node) => (swapAxes ? node.z : node.x)));
  const plateWidth = clamp(
    PLATE_RANGE[0],
    PLATE_RANGE[1],
    (canvasWidth / lanes.size) * PLATE_SHARE,
  );
  const xs = yard.nodes.map((node) => node.x);
  const zs = yard.nodes.map((node) => node.z);
  const center: [number, number, number] = [
    -(Math.min(...xs) + Math.max(...xs)) / 2,
    0,
    -(Math.min(...zs) + Math.max(...zs)) / 2,
  ];
  const trainProgress = () => (reduceMotion ? RESTING_PROGRESS : progress.get());
  const trackPalette = ({ from, to }: ArchitectureLayout["edges"][number]) =>
    tonedPalette(palette, highlightTone(highlighted, from, to));

  // Runs before Bounds frames the yard, which keeps the camera's direction.
  useLayoutEffect(() => {
    camera.position.setFromSphericalCoords(CAMERA_DISTANCE, tallCanvas ? STEEP_POLAR : POLAR, 0);
  }, [camera, tallCanvas]);

  useMotionValueEvent(progress, "change", () => {
    if (!reduceMotion) invalidate();
  });

  return (
    <group rotation={[0, turn, 0]} scale={[1, 1, swapAxes ? -1 : 1]}>
      <group position={center}>
        {tracks.map(({ edge, curve }) => (
          <Track
            key={`${edge.from}-${edge.to}-${edge.kind}`}
            curve={curve}
            kind={edge.kind}
            palette={trackPalette(edge)}
          />
        ))}
        {tracks.map(({ edge, curve }) => (
          <Train
            key={`${edge.from}-${edge.to}-${edge.kind}`}
            curve={curve}
            cars={sceneTracks[edge.kind].cars}
            progress={trainProgress}
            palette={trackPalette(edge)}
          />
        ))}
        {yard.nodes.map((node) => (
          <NodeModel
            key={node.id}
            node={node}
            palette={palette}
            tone={highlightTone(highlighted, node.id)}
            labels={labels}
            plateWidth={plateWidth}
          />
        ))}
      </group>
    </group>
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
        className={cn("relative isolate overflow-hidden bg-board", architectureFrame)}
      >
        {/* Orbit controls claim every touch; vertical swipes stay with the page so it still scrolls. */}
        {labels && (
          <Canvas
            orthographic
            flat
            frameloop="demand"
            dpr={[1, 2]}
            camera={{ zoom: 40, near: 0.1, far: 500 }}
            className="touch-pan-y!"
          >
            <FirstFrame onDrawn={onDrawn} />
            <ambientLight intensity={1.4} />
            <directionalLight position={[-6, 10, 8]} intensity={1.6} />
            <Bounds fit clip observe margin={1.15} maxDuration={SNAP}>
              <Yard layout={layout} progress={progress} highlighted={highlighted} labels={labels} />
            </Bounds>
            <OrbitControls
              makeDefault
              enableZoom={false}
              enablePan={false}
              enableDamping={!reduceMotion}
              minPolarAngle={0.5}
              maxPolarAngle={1.25}
              minAzimuthAngle={-ORBIT_REACH}
              maxAzimuthAngle={ORBIT_REACH}
            />
          </Canvas>
        )}
        <div
          ref={setLabels}
          data-testid="scene-labels"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
        />
      </div>
      <ArchitectureCaption layout={layout} view="scene" />
    </figure>
  );
}
