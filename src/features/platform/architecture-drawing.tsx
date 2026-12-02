import { useId, type ReactNode } from "react";
import type { Architecture, LabelKey } from "@/content/schema";
import { site } from "@/content/site";
import { cn } from "@/lib/cn";
import { layoutArchitecture, placedNode, type ArchitectureLayout } from "./layout-architecture";

type NodeKind = ArchitectureLayout["nodes"][number]["kind"];
type EdgeKind = ArchitectureLayout["edges"][number]["kind"];
type Point = ArchitectureLayout["edges"][number]["points"][number];
type Box = { left: number; top: number; width: number; height: number };

const UNIT = 56;
const NODE_WIDTH = 200;
const NODE_HEIGHT = 72;
const MARGIN = 28;
const LINE_CHARACTERS = 20;
const LINE_HEIGHT = 18;
// On a phone the drawing keeps its labels legible, and pans sideways rather than shrink below this.
const PHONE_SCALE = 0.7;
// The phone frame's inner height: 30rem less its borders.
const PHONE_FRAME_HEIGHT = 476;

const nodeLabels = {
  client: "nodeClient",
  service: "nodeService",
  queue: "nodeQueue",
  store: "nodeStore",
  external: "nodeExternal",
} as const satisfies Record<NodeKind, LabelKey>;

const edgeLabels = {
  request: "edgeRequest",
  message: "edgeMessage",
  stream: "edgeStream",
} as const satisfies Record<EdgeKind, LabelKey>;

const edgeStrokes = {
  request: { width: 2, dash: undefined },
  message: { width: 2, dash: "9 6" },
  stream: { width: 3, dash: "0.5 7" },
} satisfies Record<EdgeKind, { width: number; dash: string | undefined }>;

// Both views share one frame size, so the scene replacing the drawing never moves the page.
export const architectureFrame = "h-[30rem] rounded-md border-2 border-flap-edge md:h-[36rem]";

export const crossFade = "transition-[opacity,visibility] duration-(--motion-fade) ease-out";

// In the scene, trains run on message and stream tracks; their rails are brighter than a request's.
export const sceneTracks = {
  request: { rail: "dim", cars: 0 },
  message: { rail: "ink", cars: 1 },
  stream: { rail: "ink", cars: 2 },
} as const satisfies Record<EdgeKind, { rail: "dim" | "ink"; cars: number }>;

const railStrokes = { dim: "stroke-dim", ink: "stroke-ink" } as const;

export type HighlightTone = "plain" | "lit" | "back";

// While a decision is lit, its nodes and the tracks between them light up and everything else steps back.
export function highlightTone(highlighted: string[], ...ids: string[]): HighlightTone {
  if (highlighted.length === 0) return "plain";
  return ids.every((id) => highlighted.includes(id)) ? "lit" : "back";
}

const toneChange = "transition-[opacity,stroke] duration-(--motion-quick) ease-out";
const nodeTones = { plain: "", lit: "", back: "opacity-30" } satisfies Record<
  HighlightTone,
  string
>;
const trackTones = {
  plain: "stroke-dim",
  lit: "stroke-(--line)",
  back: "stroke-dim opacity-20",
} satisfies Record<HighlightTone, string>;
const RING = 8;

// A platform with its edge strip, a station sign, a dashed siding, a depot under its roof, a signal lamp.
const shapes = {
  client: ({ left, top, width, height }) => (
    <>
      <rect x={left} y={top} width={width} height={height} rx={3} className="fill-flap" />
      <rect x={left} y={top + height - 5} width={width} height={5} className="fill-ink" />
    </>
  ),
  service: ({ left, top, width, height }) => (
    <rect
      x={left}
      y={top}
      width={width}
      height={height}
      rx={4}
      strokeWidth={2}
      className="fill-flap stroke-ink"
    />
  ),
  queue: ({ left, top, width, height }) => (
    <rect
      x={left}
      y={top}
      width={width}
      height={height}
      rx={3}
      strokeWidth={2}
      strokeDasharray="7 5"
      className="fill-board stroke-dim"
    />
  ),
  store: ({ left, top, width, height }) => (
    <>
      <polygon
        points={`${left},${top} ${left + width / 2},${top - 12} ${left + width},${top}`}
        className="fill-flap-edge"
      />
      <rect x={left} y={top} width={width} height={height} className="fill-flap" />
    </>
  ),
  external: ({ left, top, width, height }) => (
    <>
      <rect
        x={left}
        y={top}
        width={width}
        height={height}
        rx={3}
        strokeWidth={2}
        className="fill-board stroke-dim"
      />
      <circle cx={left + width - 10} cy={top + 10} r={4} className="fill-dim" />
    </>
  ),
} satisfies Record<NodeKind, (box: Box) => ReactNode>;

function labelLines(label: string): string[] {
  return label.split(" ").reduce<string[]>((lines, word) => {
    const last = lines.at(-1);
    const joined = `${last} ${word}`;
    if (last === undefined || joined.length > LINE_CHARACTERS) return [...lines, word];
    return [...lines.slice(0, -1), joined];
  }, []);
}

function NodeLabel({ label, x, y }: { label: string; x: number; y: number }) {
  const lines = labelLines(label);
  const firstLineOffset = (-(lines.length - 1) * LINE_HEIGHT) / 2;

  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      dominantBaseline="central"
      className="fill-ink font-sign text-base tracking-[0.04em] uppercase"
    >
      {lines.map((line, index) => (
        <tspan key={index} x={x} dy={index === 0 ? firstLineOffset : LINE_HEIGHT}>
          {/* The trailing space keeps the label's words apart in its text content. */}
          {index < lines.length - 1 ? `${line} ` : line}
        </tspan>
      ))}
    </text>
  );
}

function toPixels([x, , z]: Point): [number, number] {
  return [x * UNIT, z * UNIT];
}

// Tracks start and end on a node's side, not its centre, so the arrowhead stays visible.
function trackPath(points: Point[]): string {
  const pixels = points.map(toPixels);
  const pullIn = ([x, y]: [number, number], [towardX, towardY]: [number, number]) => [
    x + Math.sign(towardX - x) * (NODE_WIDTH / 2),
    y + Math.sign(towardY - y) * (NODE_HEIGHT / 2),
  ];
  const ends = [
    pullIn(pixels[0], pixels[1]),
    ...pixels.slice(1, -1),
    pullIn(pixels[pixels.length - 1], pixels[pixels.length - 2]),
  ];
  return ends.map(([x, y], index) => `${index === 0 ? "M" : "L"}${x} ${y}`).join(" ");
}

function drawingBounds({ nodes, edges }: ArchitectureLayout) {
  const xs = [
    ...nodes.map((node) => node.x),
    ...edges.flatMap((edge) => edge.points.map(([x]) => x)),
  ];
  const zs = [
    ...nodes.map((node) => node.z),
    ...edges.flatMap((edge) => edge.points.map(([, , z]) => z)),
  ];
  const left = Math.min(...xs) * UNIT - NODE_WIDTH / 2 - MARGIN;
  const top = Math.min(...zs) * UNIT - NODE_HEIGHT / 2 - MARGIN;
  const width = Math.max(...xs) * UNIT + NODE_WIDTH / 2 + MARGIN - left;
  const height = Math.max(...zs) * UNIT + NODE_HEIGHT / 2 + MARGIN - top;
  return { left, top, width, height };
}

function inLegendOrder<Kind extends string>(kinds: Kind[], order: Record<Kind, unknown>): Kind[] {
  const keys = Object.keys(order);
  return [...new Set(kinds)].toSorted((a, b) => keys.indexOf(a) - keys.indexOf(b));
}

const edgeGlyphs = {
  drawing: (kind: EdgeKind) => (
    <line
      x1={2}
      y1={13}
      x2={38}
      y2={13}
      strokeWidth={edgeStrokes[kind].width}
      strokeDasharray={edgeStrokes[kind].dash}
      strokeLinecap="round"
      className="stroke-dim"
    />
  ),
  scene: (kind: EdgeKind) => (
    <>
      {[4, 11, 18, 25, 32].map((x) => (
        <rect key={x} x={x} y={7} width={2} height={12} className="fill-flap-edge" />
      ))}
      {[10, 16].map((y) => (
        <line
          key={y}
          x1={0}
          y1={y}
          x2={40}
          y2={y}
          strokeWidth={1.5}
          className={railStrokes[sceneTracks[kind].rail]}
        />
      ))}
      {Array.from({ length: sceneTracks[kind].cars }, (_, car) => (
        <rect key={car} x={22 - car * 13} y={8} width={11} height={10} className="fill-(--line)" />
      ))}
    </>
  ),
} satisfies Record<"drawing" | "scene", (kind: EdgeKind) => ReactNode>;

type View = keyof typeof edgeGlyphs;

function Legend({ layout, view }: { layout: ArchitectureLayout; view: View }) {
  const nodeKinds = inLegendOrder(
    layout.nodes.map((node) => node.kind),
    nodeLabels,
  );
  const edgeKinds = inLegendOrder(
    layout.edges.map((edge) => edge.kind),
    edgeLabels,
  );

  return (
    <ul className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-dim">
      {nodeKinds.map((kind) => (
        <li key={kind} className="flex items-center gap-2">
          <svg aria-hidden="true" width={40} height={26} viewBox="-2 -14 44 40">
            {shapes[kind]({ left: 4, top: 0, width: 36, height: 24 })}
          </svg>
          {site.labels[nodeLabels[kind]]}
        </li>
      ))}
      {edgeKinds.map((kind) => (
        <li key={kind} className="flex items-center gap-2">
          <svg aria-hidden="true" width={40} height={26}>
            {edgeGlyphs[view](kind)}
          </svg>
          {site.labels[edgeLabels[kind]]}
        </li>
      ))}
    </ul>
  );
}

export function ArchitectureCaption({ layout, view }: { layout: ArchitectureLayout; view: View }) {
  const connection = ({ from, to, kind }: ArchitectureLayout["edges"][number]) =>
    `${placedNode(layout.nodes, from).label} → ${placedNode(layout.nodes, to).label}, ${site.labels[edgeLabels[kind]]}`;

  return (
    <figcaption>
      <Legend layout={layout} view={view} />
      <ul className="sr-only">
        {layout.edges.map((edge) => (
          <li key={`${edge.from}-${edge.to}-${edge.kind}`}>{connection(edge)}</li>
        ))}
      </ul>
    </figcaption>
  );
}

type Props = { architecture: Architecture; title: string; highlighted: string[] };

export function ArchitectureDrawing({ architecture, title, highlighted }: Props) {
  const arrowId = useId();
  const layout = layoutArchitecture(architecture);
  const frame = drawingBounds(layout);

  return (
    <figure className="flex flex-col gap-5">
      {/* The drawing fits its frame; on a phone it keeps its labels legible and pans sideways, while
          the page keeps the vertical wheel. */}
      <section
        aria-label={`${site.labels.architecture}: ${title}`}
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrolling frame needs focus to scroll by keyboard
        tabIndex={0}
        className={cn("overflow-x-auto overflow-y-hidden", architectureFrame)}
      >
        <svg
          role="img"
          aria-label={`${site.labels.architectureDrawing}: ${title}`}
          width={frame.width * Math.min(PHONE_SCALE, PHONE_FRAME_HEIGHT / frame.height)}
          viewBox={`${frame.left} ${frame.top} ${frame.width} ${frame.height}`}
          className="block h-full min-w-full md:w-full"
        >
          <defs>
            <marker
              id={arrowId}
              viewBox="0 0 10 10"
              refX={10}
              refY={5}
              markerWidth={10}
              markerHeight={10}
              markerUnits="userSpaceOnUse"
              orient="auto"
            >
              <path d="M0 0 L10 5 L0 10 Z" className="fill-dim" />
            </marker>
          </defs>
          {layout.edges.map((edge) => (
            <path
              key={`${edge.from}-${edge.to}-${edge.kind}`}
              d={trackPath(edge.points)}
              fill="none"
              strokeWidth={edgeStrokes[edge.kind].width}
              strokeDasharray={edgeStrokes[edge.kind].dash}
              strokeLinecap="round"
              strokeLinejoin="round"
              markerEnd={`url(#${arrowId})`}
              className={cn(toneChange, trackTones[highlightTone(highlighted, edge.from, edge.to)])}
            />
          ))}
          {layout.nodes.map((node) => {
            const left = node.x * UNIT - NODE_WIDTH / 2;
            const top = node.z * UNIT - NODE_HEIGHT / 2;
            const roof = node.kind === "store" ? 12 : 0;
            const tone = highlightTone(highlighted, node.id);
            return (
              <g
                key={node.id}
                data-node={node.id}
                data-highlighted={tone === "lit" || undefined}
                className={cn(toneChange, nodeTones[tone])}
              >
                {tone === "lit" ? (
                  <rect
                    x={left - RING}
                    y={top - RING - roof}
                    width={NODE_WIDTH + 2 * RING}
                    height={NODE_HEIGHT + 2 * RING + roof}
                    rx={8}
                    strokeWidth={3}
                    className="fill-none stroke-(--line)"
                  />
                ) : null}
                {shapes[node.kind]({ left, top, width: NODE_WIDTH, height: NODE_HEIGHT })}
                <NodeLabel label={node.label} x={node.x * UNIT} y={node.z * UNIT} />
              </g>
            );
          })}
        </svg>
      </section>
      <ArchitectureCaption layout={layout} view="drawing" />
    </figure>
  );
}
