import { Bounds, OrbitControls } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { useMotionValueEvent, useReducedMotion, type MotionValue } from "motion/react";
import { useMemo, useState } from "react";
import { Vector3 } from "three";
import type { Architecture } from "@/content/schema";
import { ArchitectureCaption } from "./architecture-drawing";
import { layoutArchitecture, type ArchitectureLayout } from "./layout-architecture";
import { NodeModel, Track, Train, trackCurve, usePalette } from "./scene-parts";

const POLAR = 0.85;
const AZIMUTH = 0;
const ORBIT_REACH = Math.PI / 4;
const CAMERA_DISTANCE = 60;
// Trains stop halfway along their tracks when motion is reduced.
const RESTING_PROGRESS = 0.5;
// Bounds eases the camera into frame over this many seconds; framing should snap, not animate.
const SNAP = 0.001;

type EdgeKind = ArchitectureLayout["edges"][number]["kind"];

const isTrainKind = (kind: EdgeKind): kind is "message" | "stream" =>
  kind === "message" || kind === "stream";

type YardProps = {
  layout: ArchitectureLayout;
  progress: MotionValue<number>;
  labels: HTMLElement;
};

function Yard({ layout, progress, labels }: YardProps) {
  const palette = usePalette();
  const reduceMotion = useReducedMotion();
  const invalidate = useThree((state) => state.invalidate);
  // A tall canvas turns the yard so its columns run down the screen.
  const portrait = useThree((state) => state.size.width < state.size.height);
  const tracks = useMemo(
    () => layout.edges.map((edge) => ({ edge, curve: trackCurve(edge.points) })),
    [layout],
  );
  const xs = layout.nodes.map((node) => node.x);
  const zs = layout.nodes.map((node) => node.z);
  const center: [number, number, number] = [
    -(Math.min(...xs) + Math.max(...xs)) / 2,
    0,
    -(Math.min(...zs) + Math.max(...zs)) / 2,
  ];
  const trainProgress = () => (reduceMotion ? RESTING_PROGRESS : progress.get());

  useMotionValueEvent(progress, "change", () => {
    if (!reduceMotion) invalidate();
  });

  return (
    <group rotation={[0, portrait ? -Math.PI / 2 : 0, 0]}>
      <group position={center}>
        {tracks.map(({ edge, curve }) => (
          <Track
            key={`${edge.from}-${edge.to}-${edge.kind}`}
            curve={curve}
            kind={edge.kind}
            palette={palette}
          />
        ))}
        {tracks.map(
          ({ edge, curve }) =>
            isTrainKind(edge.kind) && (
              <Train
                key={`${edge.from}-${edge.to}-${edge.kind}`}
                curve={curve}
                kind={edge.kind}
                progress={trainProgress}
                palette={palette}
              />
            ),
        )}
        {layout.nodes.map((node) => (
          <NodeModel key={node.id} node={node} palette={palette} labels={labels} />
        ))}
      </group>
    </group>
  );
}

type Props = { architecture: Architecture; progress: MotionValue<number> };

export function ArchitectureScene({ architecture, progress }: Props) {
  const layout = layoutArchitecture(architecture);
  const reduceMotion = useReducedMotion();
  // Labels mount straight into the frame: drei re-creates them when the canvas connects its events, which can leave one empty.
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const camera = new Vector3().setFromSphericalCoords(CAMERA_DISTANCE, POLAR, AZIMUTH);

  return (
    <figure className="flex flex-col gap-5">
      <div
        ref={setFrame}
        data-testid="architecture-scene"
        className="relative isolate h-[30rem] overflow-hidden rounded-md border-2 border-flap-edge bg-board md:h-[32rem]"
      >
        {/* Orbit controls claim every touch; vertical swipes stay with the page so it still scrolls. */}
        {frame && (
          <Canvas
            orthographic
            flat
            frameloop="demand"
            dpr={[1, 2]}
            camera={{ position: camera, zoom: 40, near: 0.1, far: 500 }}
            className="touch-pan-y!"
          >
            <ambientLight intensity={1.4} />
            <directionalLight position={[-6, 10, 8]} intensity={1.6} />
            <Bounds fit clip observe margin={1.1} maxDuration={SNAP}>
              <Yard layout={layout} progress={progress} labels={frame} />
            </Bounds>
            <OrbitControls
              makeDefault
              enableZoom={false}
              enablePan={false}
              enableDamping={!reduceMotion}
              minPolarAngle={0.35}
              maxPolarAngle={1.1}
              minAzimuthAngle={AZIMUTH - ORBIT_REACH}
              maxAzimuthAngle={AZIMUTH + ORBIT_REACH}
            />
          </Canvas>
        )}
      </div>
      <ArchitectureCaption layout={layout} />
    </figure>
  );
}
