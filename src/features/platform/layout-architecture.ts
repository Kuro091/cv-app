import type { Architecture } from "@/content/schema";

type ArchitectureNode = Architecture["nodes"][number];
type ArchitectureEdge = Architecture["edges"][number];
export type NodeKind = ArchitectureNode["kind"];
export type EdgeKind = ArchitectureEdge["kind"];
export type Point = [number, number, number];

export type PlacedNode = {
  id: string;
  x: number;
  y: number;
  z: number;
  kind: NodeKind;
  label: string;
};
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

type Run = { x: number; reaches: PlacedNode[] };

type TrackPlan = {
  from: PlacedNode;
  to: PlacedNode;
  exitSide: number;
  entrySide: number;
  runs: Run[];
  laneZ: number | undefined;
};

// Tracks leave and enter a node sideways and turn only in the gaps between columns, or in the lane
// between rows when they cross a column, so they never run through another node.
function planTrack(from: PlacedNode, to: PlacedNode, direction: number): TrackPlan {
  const exitX = from.x + (direction * COLUMN_STEP) / 2;
  const crossesColumn = Math.abs(to.x - from.x) > COLUMN_STEP;
  const entryX = crossesColumn ? to.x - (direction * COLUMN_STEP) / 2 : exitX;
  return {
    from,
    to,
    exitSide: direction,
    entrySide: Math.sign(entryX - to.x),
    runs: crossesColumn
      ? [
          { x: exitX, reaches: [from] },
          { x: entryX, reaches: [to] },
        ]
      : [{ x: exitX, reaches: [from, to] }],
    laneZ: crossesColumn ? to.z - ROW_STEP / 2 : undefined,
  };
}

// A track between two nodes of one column turns in whichever side gap is less busy.
function planTracks(pairs: [PlacedNode, PlacedNode][]): TrackPlan[] {
  const isSameColumn = (index: number) => pairs[index][0].x === pairs[index][1].x;
  const order = pairs
    .map((_, index) => index)
    .toSorted((a, b) => Number(isSameColumn(a)) - Number(isSameColumn(b)));
  const plans: TrackPlan[] = [];
  const busyGaps: number[] = [];
  for (const index of order) {
    const [from, to] = pairs[index];
    const runsAt = (side: number) =>
      busyGaps.filter((x) => x === from.x + (side * COLUMN_STEP) / 2).length;
    const quieterSide = runsAt(-1) < runsAt(1) ? -1 : 1;
    const direction = isSameColumn(index) ? quieterSide : Math.sign(to.x - from.x);
    plans[index] = planTrack(from, to, direction);
    busyGaps.push(...plans[index].runs.map((run) => run.x));
  }
  return plans;
}

// Track pieces sharing a row of a gap, a gap or a lane sit side by side instead of on top of each other.
function spread<T>(
  items: T[],
  groupOf: (item: T) => string,
  order: (group: T[]) => T[],
  widest: number,
): number[] {
  return items.map((item) => {
    const group = order(items.filter((other) => groupOf(other) === groupOf(item)));
    const step = Math.min(TRACK_STEP, widest / Math.max(1, group.length - 1));
    return (group.indexOf(item) - (group.length - 1) / 2) * step;
  });
}

const isStraight = (plan: TrackPlan) =>
  plan.laneZ === undefined && plan.from.x !== plan.to.x && plan.from.z === plan.to.z;

// Stubs meeting one gap at one row share a spread, whichever node they come from, so stubs facing
// each other across the gap never lie on one line. A straight track has one stub for both ends.
function portZs(plans: TrackPlan[]): { start: number; end: number }[] {
  const endsByPlan = plans.map((plan) => {
    const exit = {
      key: `${plan.from.x + (plan.exitSide * COLUMN_STEP) / 2} ${plan.from.z}`,
      toward: plan.to.z,
    };
    const entry = {
      key: `${plan.to.x + (plan.entrySide * COLUMN_STEP) / 2} ${plan.to.z}`,
      toward: plan.from.z,
    };
    return isStraight(plan) ? [exit] : [exit, entry];
  });
  const offsets = spread(
    endsByPlan.flat(),
    (end) => end.key,
    (group) => group.toSorted((a, b) => a.toward - b.toward),
    PORT_SPREAD,
  );
  return plans.map((plan, index) => {
    const first = endsByPlan.slice(0, index).flat().length;
    const last = first + endsByPlan[index].length - 1;
    return { start: plan.from.z + offsets[first], end: plan.to.z + offsets[last] };
  });
}

function routeTracks(plans: TrackPlan[]): Point[][] {
  const ports = portZs(plans);
  const runs = plans.flatMap((plan, index) =>
    plan.runs.map(({ x, reaches }) => ({
      index,
      x,
      top: Math.min(plan.from.z, plan.to.z),
      reach: reaches.reduce((sum, node) => sum + Math.sign(node.x - x), 0),
    })),
  );
  // Runs whose stubs reach left sit left of runs whose stubs reach right.
  const runOffsets = spread(
    runs,
    (run) => String(run.x),
    (group) => group.toSorted((a, b) => a.reach - b.reach || a.top - b.top),
    GAP_SPREAD,
  );
  const laneOffsets = spread(
    plans,
    (plan) => String(plan.laneZ),
    (group) => group.toSorted((a, b) => a.from.x - b.from.x),
    GAP_SPREAD,
  );

  return plans.map((plan, index) => {
    const startZ = ports[index].start;
    const endZ = ports[index].end;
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
    planTracks(
      architecture.edges.map((edge) => [placedNode(nodes, edge.from), placedNode(nodes, edge.to)]),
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
