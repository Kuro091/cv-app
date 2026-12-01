import type { Architecture } from "@/content/schema";

type ArchitectureNode = Architecture["nodes"][number];
type ArchitectureEdge = Architecture["edges"][number];
type NodeKind = ArchitectureNode["kind"];
type EdgeKind = ArchitectureEdge["kind"];
type Point = [number, number, number];

type PlacedNode = { id: string; x: number; y: number; z: number; kind: NodeKind; label: string };
type RoutedEdge = { from: string; to: string; kind: EdgeKind; points: Point[] };
export type ArchitectureLayout = { nodes: PlacedNode[]; edges: RoutedEdge[] };

const COLUMN_STEP = 5;
const ROW_STEP = 2.5;
const TRACK_STEP = 0.2;
const PORT_SPREAD = 0.8;
const GAP_SPREAD = 1.2;

const sitsBelowService = (kind: NodeKind) => kind === "queue" || kind === "store";

function joins(edge: ArchitectureEdge, a: string, b: string): boolean {
  return (edge.from === a && edge.to === b) || (edge.from === b && edge.to === a);
}

// Longest chain of service-to-service calls into this one; the path guard keeps a cycle finite.
function serviceDepth(id: string, links: ArchitectureEdge[], path: string[]): number {
  const callers = links.filter((link) => link.to === id && !path.includes(link.from));
  return Math.max(
    0,
    ...callers.map((link) => 1 + serviceDepth(link.from, links, [...path, link.from])),
  );
}

function columnsOf({ nodes, edges }: Architecture): number[] {
  const services = nodes.filter((node) => node.kind === "service");
  const serviceIds = new Set(services.map((service) => service.id));
  const serviceLinks = edges.filter((edge) => serviceIds.has(edge.from) && serviceIds.has(edge.to));
  const serviceColumn = (id: string) => 1 + serviceDepth(id, serviceLinks, [id]);
  const externalColumn = Math.max(1, ...services.map((service) => serviceColumn(service.id))) + 1;

  return nodes.map((node) => {
    if (node.kind === "client") return 0;
    if (node.kind === "service") return serviceColumn(node.id);
    if (node.kind === "external") return externalColumn;
    const anchor = services.find((service) =>
      edges.some((edge) => joins(edge, node.id, service.id)),
    );
    return anchor ? serviceColumn(anchor.id) : 1;
  });
}

function straighten(points: Point[]): Point[] {
  return points.filter((point, index) => {
    if (index === 0 || index === points.length - 1) return true;
    const previous = points[index - 1];
    const next = points[index + 1];
    const onVerticalRun = previous[0] === point[0] && point[0] === next[0];
    const onHorizontalRun = previous[2] === point[2] && point[2] === next[2];
    return !onVerticalRun && !onHorizontalRun;
  });
}

type TrackPlan = {
  from: PlacedNode;
  to: PlacedNode;
  exitSide: number;
  entrySide: number;
  gaps: number[];
  laneZ: number | undefined;
};

// Tracks leave and enter a node sideways and turn only in the gaps between columns, or in the lane
// between rows when they cross a column, so they never run through another node.
function planTrack(from: PlacedNode, to: PlacedNode): TrackPlan {
  const direction = to.x < from.x ? -1 : 1;
  const exitX = from.x + (direction * COLUMN_STEP) / 2;
  const crossesColumn = Math.abs(to.x - from.x) > COLUMN_STEP;
  const entryX = crossesColumn ? to.x - (direction * COLUMN_STEP) / 2 : exitX;
  return {
    from,
    to,
    exitSide: direction,
    entrySide: Math.sign(entryX - to.x),
    gaps: crossesColumn ? [exitX, entryX] : [exitX],
    laneZ: crossesColumn ? to.z - ROW_STEP / 2 : undefined,
  };
}

// Tracks sharing a node side, a gap or a lane sit side by side instead of on top of each other.
function spread<T>(
  items: T[],
  groupOf: (item: T) => string,
  rankOf: (item: T) => number,
  widest: number,
): number[] {
  return items.map((item) => {
    const group = items
      .filter((other) => groupOf(other) === groupOf(item))
      .toSorted((a, b) => rankOf(a) - rankOf(b));
    const step = Math.min(TRACK_STEP, widest / Math.max(1, group.length - 1));
    return (group.indexOf(item) - (group.length - 1) / 2) * step;
  });
}

function routeTracks(plans: TrackPlan[]): Point[][] {
  const ends = plans.flatMap((plan) => [
    { node: plan.from.id, side: plan.exitSide, toward: plan.to.z },
    { node: plan.to.id, side: plan.entrySide, toward: plan.from.z },
  ]);
  const ports = spread(
    ends,
    (end) => `${end.node} ${end.side}`,
    (end) => end.toward,
    PORT_SPREAD,
  );
  const runs = plans.flatMap((plan, index) =>
    plan.gaps.map((x) => ({ index, x, top: Math.min(plan.from.z, plan.to.z) })),
  );
  const runOffsets = spread(
    runs,
    (run) => String(run.x),
    (run) => run.top,
    GAP_SPREAD,
  );
  const laneOffsets = spread(
    plans,
    (plan) => String(plan.laneZ),
    (plan) => plan.from.x,
    GAP_SPREAD,
  );

  return plans.map((plan, index) => {
    const startZ = plan.from.z + ports[2 * index];
    const endZ = plan.to.z + ports[2 * index + 1];
    const [exitX, entryX] = runs
      .map((run, runIndex) => ({ ...run, x: run.x + runOffsets[runIndex] }))
      .filter((run) => run.index === index)
      .map((run) => run.x);
    const start: Point = [plan.from.x, 0, startZ];
    const end: Point = [plan.to.x, 0, endZ];
    if (plan.laneZ === undefined) {
      return straighten([start, [exitX, 0, startZ], [exitX, 0, endZ], end]);
    }
    const laneZ = plan.laneZ + laneOffsets[index];
    return straighten([
      start,
      [exitX, 0, startZ],
      [exitX, 0, laneZ],
      [entryX, 0, laneZ],
      [entryX, 0, endZ],
      end,
    ]);
  });
}

export function placedNode(nodes: PlacedNode[], id: string): PlacedNode {
  const node = nodes.find((candidate) => candidate.id === id);
  if (!node) throw new Error(`Architecture edge names an unknown node: ${id}`);
  return node;
}

export function layoutArchitecture(architecture: Architecture): ArchitectureLayout {
  const columns = columnsOf(architecture);
  const slots = architecture.nodes.map((node, index) => ({ node, column: columns[index] }));
  const stacked = slots.toSorted(
    (a, b) => Number(sitsBelowService(a.node.kind)) - Number(sitsBelowService(b.node.kind)),
  );

  const nodes = slots.map(({ node, column }) => {
    const row = stacked
      .filter((slot) => slot.column === column)
      .findIndex((slot) => slot.node === node);
    return {
      id: node.id,
      kind: node.kind,
      label: node.label,
      x: column * COLUMN_STEP,
      y: 0,
      z: row * ROW_STEP,
    };
  });

  const tracks = routeTracks(
    architecture.edges.map((edge) =>
      planTrack(placedNode(nodes, edge.from), placedNode(nodes, edge.to)),
    ),
  );
  const edges = architecture.edges.map((edge, index) => ({
    from: edge.from,
    to: edge.to,
    kind: edge.kind,
    points: tracks[index],
  }));

  return { nodes, edges };
}
