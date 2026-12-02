import type { Plot, Route, State } from "../data/model";
export type Point = [number, number];
export const stepX = 110,
  stepY = 79,
  margin = 30;
export function bounds(plots: Plot[]) {
  return [
    2 * margin + Math.max(1, ...plots.map((p) => p.col_no)) * stepX,
    2 * margin + Math.max(1, ...plots.map((p) => p.row_no)) * stepY,
  ] as Point;
}
export function center(p: Plot): Point {
  return [margin + (p.col_no - 0.5) * stepX, margin + (p.row_no - 0.5) * stepY];
}
export function corridor(start: Point, end: Point): Point[] {
  // A shortest path on the unobstructed orthogonal corridor lattice.
  const path: Point[] = [start];
  let [x, y] = start;
  while (x !== end[0]) {
    x += Math.sign(end[0] - x);
    path.push([x, y]);
  }
  while (y !== end[1]) {
    y += Math.sign(end[1] - y);
    path.push([x, y]);
  }
  return path;
}
export function routePoints(state: State, r: Route): Point[] {
  const get = (id: string) =>
    state.plots.find(
      (p) => p.id === state.companies.find((c) => c.id === id)?.plot_id,
    );
  const a = get(r.supplier),
    b = get(r.receiver);
  if (!a || !b) return [];
  const ac = center(a),
    bc = center(b);
  const edge = (p: Plot, other: Plot): Point => [
    p.col_no - (other.col_no < p.col_no ? 1 : 0),
    p.row_no - (other.row_no < p.row_no ? 1 : 0),
  ];
  const start = edge(a, b),
    end = edge(b, a);
  const stops = [start, ...r.waypoints, end];
  const grid = stops
    .slice(1)
    .flatMap((p, i) => corridor(stops[i], p).slice(i ? 1 : 0));
  const lane =
    ((state.routes
      .map((x) => x.id)
      .sort()
      .indexOf(r.id) %
      7) -
      3) *
    1.3;
  const screen = grid.map(([x, y]): Point => [
    margin + x * stepX + lane,
    margin + y * stepY + lane,
  ]);
  return [ac, [ac[0], screen[0][1]], ...screen, [bc[0], screen.at(-1)![1]], bc];
}
export function metres(state: State, r: Route) {
  const scale = state.settings[0]?.plot_metres;
  const pts = routePoints(state, r);
  if (!scale || !pts.length) return null;
  return pts
    .slice(1)
    .reduce(
      (sum, p, i) =>
        sum +
        (Math.abs(p[0] - pts[i][0]) / stepX) * scale +
        (Math.abs(p[1] - pts[i][1]) / stepY) * scale,
      0,
    );
}
