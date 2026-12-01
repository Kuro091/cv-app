import { useEffect, useRef, useSyncExternalStore } from "react";
import { animate, motion, useInView, useMotionValue, useReducedMotion } from "motion/react";
import type { Line } from "@/content/schema";
import { cn } from "@/lib/cn";

type Point = [number, number];
export type Route = { line: Line; points: Point[]; stations: Point[] };

// The whole map is drawn at this opacity, so the dimmest text over its brightest train keeps 4.5:1.
const MAP_OPACITY = 0.22;
const CORNER_RADIUS = 40;
const TRAIN_LENGTH = 22;
const TRAINS_PER_LINE = 2;
// In viewBox units per second: a train takes about a minute to cross the board.
const TRAIN_SPEED = 24;
// A still map shows its trains partway along their lines rather than at the edges.
const RESTING_SHARE = 0.45;

const distance = ([ax, ay]: Point, [bx, by]: Point) => Math.hypot(bx - ax, by - ay);

function toward(from: Point, to: Point, length: number): Point {
  const share = length / distance(from, to);
  return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
}

// Straight runs joined by rounded bends, as on a metro map.
function routePath(points: Point[]): string {
  const bends = points.slice(1, -1).map((corner, index) => {
    const before = points[index];
    const after = points[index + 2];
    const radius = Math.min(
      CORNER_RADIUS,
      distance(before, corner) / 2,
      distance(corner, after) / 2,
    );
    const [enterX, enterY] = toward(corner, before, radius);
    const [leaveX, leaveY] = toward(corner, after, radius);
    return `L${enterX} ${enterY} Q${corner[0]} ${corner[1]} ${leaveX} ${leaveY}`;
  });
  const [startX, startY] = points[0];
  const [endX, endY] = points[points.length - 1];
  return [`M${startX} ${startY}`, ...bends, `L${endX} ${endY}`].join(" ");
}

function routeLength(points: Point[]): number {
  return points.slice(1).reduce((total, point, index) => total + distance(points[index], point), 0);
}

function subscribeToVisibility(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

function usePageVisible() {
  return useSyncExternalStore(
    subscribeToVisibility,
    () => document.visibilityState === "visible",
    () => false,
  );
}

// The dash pattern repeats every period, so looping the offset over one period runs the trains on without a jump.
function Trains({ path, period, running }: { path: string; period: number; running: boolean }) {
  const offset = useMotionValue(-period * RESTING_SHARE);

  useEffect(() => {
    if (!running) return;
    const from = offset.get();
    const run = animate(offset, [from, from - period], {
      duration: period / TRAIN_SPEED,
      ease: "linear",
      repeat: Infinity,
    });
    return () => run.stop();
  }, [running, offset, period]);

  return (
    <motion.path
      data-train
      d={path}
      fill="none"
      strokeWidth={10}
      strokeLinecap="round"
      strokeDasharray={`${TRAIN_LENGTH} ${period - TRAIN_LENGTH}`}
      style={{ strokeDashoffset: offset }}
      className="stroke-(--line)"
    />
  );
}

function RouteLine({ route, running }: { route: Route; running: boolean }) {
  const path = routePath(route.points);

  return (
    <g data-line={route.line}>
      <path
        d={path}
        fill="none"
        strokeWidth={3}
        strokeLinecap="round"
        className="stroke-(--line) opacity-50"
      />
      {route.stations.map(([x, y]) => (
        <circle
          key={`${x} ${y}`}
          cx={x}
          cy={y}
          r={6}
          strokeWidth={3}
          className="fill-board stroke-(--line)"
        />
      ))}
      <Trains path={path} period={routeLength(route.points) / TRAINS_PER_LINE} running={running} />
    </g>
  );
}

type Props = { routes: Route[]; width: number; height: number; className?: string };

export function LineMap({ routes, width, height, className }: Props) {
  const ref = useRef<SVGSVGElement>(null);
  const inView = useInView(ref);
  const pageVisible = usePageVisible();
  const reduceMotion = useReducedMotion();
  const running = inView && pageVisible && !reduceMotion;

  return (
    <svg
      ref={ref}
      data-testid="line-map"
      aria-hidden="true"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMid slice"
      className={cn("pointer-events-none", className)}
    >
      <g opacity={MAP_OPACITY}>
        {routes.map((route) => (
          <RouteLine key={route.line} route={route} running={running} />
        ))}
      </g>
    </svg>
  );
}
