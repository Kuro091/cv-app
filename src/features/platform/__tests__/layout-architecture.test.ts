import { describe, expect, test } from "vite-plus/test";
import { caseStudies } from "@/content/case-studies";
import { layoutArchitecture, placedNode } from "../layout-architecture";

type Point = [number, number, number];
type Segment = { line: string; from: number; to: number };

// A horizontal piece lies on its z line and spans x; a vertical piece lies on its x line and spans z.
function segmentsOf(points: Point[]): Segment[] {
  return points.slice(1).map(([x, , z], index) => {
    const [previousX, , previousZ] = points[index];
    const horizontal = z === previousZ;
    const [a, b] = horizontal ? [previousX, x] : [previousZ, z];
    return {
      line: horizontal ? `z ${z.toFixed(6)}` : `x ${x.toFixed(6)}`,
      from: Math.min(a, b),
      to: Math.max(a, b),
    };
  });
}

function sharesTrack(first: Segment, second: Segment): boolean {
  const overlap = Math.min(first.to, second.to) - Math.max(first.from, second.from);
  return first.line === second.line && overlap > 1e-6;
}

describe.each(caseStudies)("layoutArchitecture for $slug", ({ architecture }) => {
  const layout = layoutArchitecture(architecture);
  const placed = (id: string) => placedNode(layout.nodes, id);

  test("returns the same layout for the same input", () => {
    expect(layoutArchitecture(structuredClone(architecture))).toEqual(layout);
  });

  test("places every node once, on its own spot at track level", () => {
    expect(layout.nodes.map((node) => node.id)).toEqual(architecture.nodes.map((node) => node.id));
    const spots = new Set(layout.nodes.map((node) => `${node.x},${node.z}`));
    expect(spots.size).toBe(layout.nodes.length);
    for (const node of layout.nodes) expect(node.y).toBe(0);
  });

  test("puts every client left of each service it requests", () => {
    const requests = architecture.edges.filter(
      (edge) => placed(edge.from).kind === "client" && placed(edge.to).kind === "service",
    );
    for (const edge of requests) {
      expect(placed(edge.from).x).toBeLessThan(placed(edge.to).x);
    }
  });

  test("puts externals right of every other node", () => {
    const externals = layout.nodes.filter((node) => node.kind === "external");
    const others = layout.nodes.filter((node) => node.kind !== "external");
    for (const external of externals) {
      for (const other of others) expect(external.x).toBeGreaterThan(other.x);
    }
  });

  test("puts queues and stores below a service they are joined to", () => {
    const belowKinds = new Set(["queue", "store"]);
    for (const node of layout.nodes.filter((candidate) => belowKinds.has(candidate.kind))) {
      const services = architecture.edges
        .filter((edge) => edge.from === node.id || edge.to === node.id)
        .flatMap((edge) => [edge.from, edge.to])
        .filter((id) => id !== node.id)
        .map(placed)
        .filter((neighbour) => neighbour.kind === "service");
      expect(services.some((service) => service.x === node.x && service.z < node.z)).toBe(true);
    }
  });

  test("routes every edge from its first node's side to its second along straight track pieces", () => {
    for (const edge of layout.edges) {
      const from = placed(edge.from);
      const to = placed(edge.to);
      const start = edge.points[0];
      const end = edge.points[edge.points.length - 1];
      expect(start[0]).toBe(from.x);
      expect(Math.abs(start[2] - from.z)).toBeLessThan(0.5);
      expect(end[0]).toBe(to.x);
      expect(Math.abs(end[2] - to.z)).toBeLessThan(0.5);
      for (const [index, point] of edge.points.slice(1).entries()) {
        const previous = edge.points[index];
        expect(point[1]).toBe(0);
        expect(point[0] === previous[0] || point[2] === previous[2]).toBe(true);
      }
    }
  });

  test("never lays two edges along the same stretch of track", () => {
    const pieces = layout.edges.map((edge) => segmentsOf(edge.points));
    const shared = pieces.flatMap((segments, index) =>
      pieces
        .slice(index + 1)
        .flatMap((others, offset) =>
          segments.some((segment) => others.some((other) => sharesTrack(segment, other)))
            ? [
                `${layout.edges[index].from}>${layout.edges[index].to} with ${layout.edges[index + 1 + offset].from}>${layout.edges[index + 1 + offset].to}`,
              ]
            : [],
        ),
    );
    expect(shared).toEqual([]);
  });
});
