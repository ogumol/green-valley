import { it, expect } from "vitest";
import { demo } from "../src/data/demo";
import { sites } from "../src/map/park";
import { routePoints, routeLength } from "../src/map/geometry";
const route = demo.routes[0];
function placed(a: number | null, b: number | null) {
  return {
    ...demo,
    routes: [route],
    companies: demo.companies.map((c) => ({
      ...c,
      plot_id: c.id === route.supplier ? a : c.id === route.receiver ? b : null,
    })),
  };
}
it("connects every pair at the boundaries without entering any plot", () => {
  for (const a of sites)
    for (const b of sites)
      if (a !== b) {
        const points = routePoints(placed(a.id, b.id), route);
        expect(points.length).toBeGreaterThan(2);
        for (const [p, [x, y]] of [
          [a, points[0]],
          [b, points.at(-1)!],
        ] as const)
          expect(
            ((x === p.x || x === p.x + p.w) && y >= p.y && y <= p.y + p.h) ||
              ((y === p.y || y === p.y + p.h) && x >= p.x && x <= p.x + p.w),
          ).toBe(true);
        points.slice(1).forEach(([x, y], i) => {
          const [u, v] = points[i];
          expect(u === x || v === y).toBe(true);
          expect(
            sites.filter(
              (p) =>
                Math.max(x, u) > p.x &&
                Math.min(x, u) < p.x + p.w &&
                Math.max(y, v) > p.y &&
                Math.min(y, v) < p.y + p.h,
            ),
          ).toEqual([]);
        });
      }
});
it("supports relocation, missing plots, parallel routes and stable length", () => {
  expect(routePoints(placed(null, 115), route)).toEqual([]);
  const s = placed(103, 115),
    extra = { ...route, id: "parallel" };
  const pair = { ...s, routes: [route, extra] };
  expect(routePoints(pair, route)).not.toEqual(routePoints(pair, extra));
  expect(routePoints(pair, route)).toEqual(
    routePoints({ ...pair, routes: [extra, route] }, route),
  );
  expect(routeLength(pair, route)).toBe(routeLength(s, route));
  expect(routePoints(s, route)).not.toEqual(
    routePoints(placed(105, 115), route),
  );
});
