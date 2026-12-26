export type Point = [number, number];

function eq(a: Point, b: Point): boolean {
  return a[0] === b[0] && a[1] === b[1];
}
function key(p: Point): string {
  return `${p[0]},${p[1]}`;
}
function manhattan(a: Point, b: Point): number {
  return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
}

export function shortestPath(
  edges: [Point, Point][],
  start: Point,
  end: Point,
): Point[] {
  if (eq(start, end)) return [start];
  const adj = new Map<string, Point[]>();
  const npt = new Map<string, Point>();
  for (const [a, b] of edges) {
    const ka = key(a),
      kb = key(b);
    npt.set(ka, a);
    npt.set(kb, b);
    adj.set(ka, [...(adj.get(ka) ?? []), b]);
    adj.set(kb, [...(adj.get(kb) ?? []), a]);
  }
  const dist: Record<string, number> = {};
  dist[key(start)] = 0;
  const prev: Record<string, Point> = {};
  const pq: [number, string][] = [[0, key(start)]];
  while (pq.length > 0) {
    pq.sort(([a], [b]) => a - b);
    const [d, u] = pq.shift()!;
    if (dist[u] === undefined || d > dist[u]) continue;
    if (u === key(end)) break;
    for (const v of adj.get(u) ?? []) {
      const kv = key(v),
        nd = d + manhattan(npt.get(u)!, v);
      if (dist[kv] === undefined || nd < dist[kv]) {
        dist[kv] = nd;
        prev[kv] = npt.get(u)!;
        pq.push([nd, kv]);
      }
    }
  }
  if (!(key(end) in prev)) return [];
  const path: Point[] = [end];
  while (!eq(path[0], start)) path.unshift(prev[key(path[0])]);
  return path;
}
export function parallel(points: Point[], offset: number): Point[] {
  return points.map(([x, y], i) => {
    const adjacent = [points[i - 1], points[i + 1]].filter(Boolean);
    return [
      x + (adjacent.some((p) => p[0] === x) ? offset : 0),
      y + (adjacent.some((p) => p[1] === y) ? offset : 0),
    ];
  });
}
