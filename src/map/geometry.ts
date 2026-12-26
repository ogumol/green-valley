import type { Route, State } from "../data/model";
import { sites, siteFor } from "./park";
import { shortestPath, parallel, type Point } from "./corridors";
export function bounds() {
  return [900, 630];
}

// Each access is specified by its plot edge and its junction on a service street.
const ports: [Point, Point][] = [
  [
    [143, 186],
    [143, 192],
  ],
  [
    [296, 140],
    [305, 140],
  ],
  [
    [164, 286],
    [164, 299],
  ],
  [
    [317, 123],
    [305, 123],
  ],
  [
    [566, 121],
    [575, 121],
  ],
  [
    [411, 286],
    [411, 299],
  ],
  [
    [584, 140],
    [575, 140],
  ],
  [
    [744, 186],
    [744, 191],
  ],
  [
    [677, 286],
    [677, 299],
  ],
  [
    [144, 312],
    [144, 299],
  ],
  [
    [250, 312],
    [250, 299],
  ],
  [
    [296, 477],
    [305, 477],
  ],
  [
    [377, 312],
    [377, 299],
  ],
  [
    [566, 361],
    [575, 361],
  ],
  [
    [566, 478],
    [575, 478],
  ],
  [
    [704, 312],
    [704, 299],
  ],
  [
    [584, 500],
    [575, 500],
  ],
];
const streets: Point[][] = [
  [77, 88, 144, 164, 250, 305, 377, 411, 575, 677, 704, 812, 845, 887].map(
    (x) => [x, 299],
  ),
  [55, 123, 140, 192, 299, 435, 477, 579].map((y) => [305, y]),
  [59, 121, 140, 191, 299, 361, 435, 478, 500, 583].map((y) => [575, y]),
  [
    [88, 192],
    [143, 192],
    [305, 192],
  ],
  [
    [575, 191],
    [744, 191],
    [812, 191],
  ],
  [
    [305, 435],
    [575, 435],
  ],
  [
    [812, 164],
    [812, 191],
    [812, 299],
  ],
  [
    [812, 164],
    [840, 164],
  ],
  [
    [88, 192],
    [88, 299],
    [88, 520],
  ],
];
export const serviceEdges: [Point, Point][] = streets.flatMap((line) =>
  line.slice(1).map((p, i): [Point, Point] => [line[i], p]),
);
export const accesses = ports;
// Waypoints are numbered intersections (0..1 west/east, 0..2 north/south).
const hubs: Point[][] = [
  [
    [305, 192],
    [305, 299],
    [305, 435],
  ],
  [
    [575, 191],
    [575, 299],
    [575, 435],
  ],
];
function path(state: State, r: Route): Point[] {
  const port = (co: string) =>
    ports[
      sites.indexOf(siteFor(state.companies.find((c) => c.id === co)?.plot_id)!)
    ];
  const a = port(r.supplier),
    b = port(r.receiver);
  if (!a || !b) return [];
  const stops = [a[1], ...r.waypoints.map(([x, y]) => hubs[x]?.[y]), b[1]];
  const points: Point[] = [a[0], a[1]];
  for (let i = 1; i < stops.length; i++) {
    if (!stops[i]) return [];
    const walk = shortestPath(serviceEdges, stops[i - 1], stops[i]);
    if (!walk.length) return [];
    points.push(...walk.slice(1));
  }
  points.push(b[0]);
  return points;
}

// Colour the conflict graph in stable ID order, reusing lanes on disjoint runs.
function segment(a: Point, b: Point) {
  return [a.join(","), b.join(",")].sort().join(":");
}
const cache = new WeakMap<
  State,
  Map<string, { points: Point[]; length: number }>
>();
function plans(state: State) {
  const cached = cache.get(state);
  if (cached) return cached;
  const used = new Map<string, Set<number>>();
  const entries = state.routes
    .filter((r) => r.status !== "Cancelled")
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((r) => {
      const pts = path(state, r),
        keys = pts.slice(1).map((b, i) => segment(pts[i], b));
      let lane = 0;
      while (keys.some((k) => used.get(k)?.has(lane))) lane++;
      for (const k of keys) {
        const set = used.get(k) ?? new Set<number>();
        set.add(lane);
        used.set(k, set);
      }
      return { r, pts, lane };
    });
  const lanes = Math.max(1, ...entries.map((e) => e.lane + 1));
  const step = Math.min(2.4, 14 / Math.max(1, lanes - 1));
  const map = new Map<string, { points: Point[]; length: number }>();
  for (const { r, pts, lane } of entries) {
    if (!pts.length) continue;
    const length = pts
      .slice(1)
      .reduce(
        (s, [x, y], i) => s + Math.abs(x - pts[i][0]) + Math.abs(y - pts[i][1]),
        0,
      );
    const offset = (lane - (lanes - 1) / 2) * step;
    const points = parallel(pts, offset);
    // Compress only the narrow horizontal service lanes between plots.
    for (const [i, [, y]] of pts.entries()) {
      if ([191, 192, 435].includes(y) && points[i][1] !== y)
        points[i][1] = y + offset * 0.4;
    }
    map.set(r.id, { points, length });
  }
  cache.set(state, map);
  return map;
}
export function routePoints(state: State, r: Route): Point[] {
  return plans(state).get(r.id)?.points ?? [];
}
export function routeLength(state: State, r: Route) {
  return plans(state).get(r.id)?.length ?? null;
}
