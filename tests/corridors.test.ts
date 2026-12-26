import { describe, it, expect } from "vitest";
import { shortestPath, parallel, type Point } from "../src/map/corridors";

describe("shortestPath", () => {
  it("returns the shortest Manhattan route between two orthogonal points", () => {
    const edges: [Point, Point][] = [
      [
        [0, 0],
        [5, 0],
      ],
      [
        [5, 0],
        [5, 5],
      ],
    ];
    edges.unshift(
      [
        [0, 0],
        [0, 9],
      ],
      [
        [0, 9],
        [5, 9],
      ],
      [
        [5, 9],
        [5, 5],
      ],
    );
    const result = shortestPath(edges, [0, 0], [5, 5]);
    expect(result).toEqual([
      [0, 0],
      [5, 0],
      [5, 5],
    ]);
  });

  it("returns the same route when start and end are swapped (inverse)", () => {
    const edges: [Point, Point][] = [
      [
        [0, 0],
        [5, 0],
      ],
      [
        [5, 0],
        [5, 5],
      ],
    ];
    const forward = shortestPath(edges, [0, 0], [5, 5]);
    const reverse = shortestPath(edges, [5, 5], [0, 0]);
    expect(reverse).toEqual([...forward].reverse());
  });

  it("returns [] when no path exists (disconnected graph)", () => {
    const edges: [Point, Point][] = [];
    const result = shortestPath(edges, [0, 0], [10, 10]);
    expect(result).toEqual([]);
  });

  it("returns [start] when start and end are the same node", () => {
    const edges: [Point, Point][] = [
      [
        [0, 0],
        [5, 0],
      ],
      [
        [5, 0],
        [5, 5],
      ],
    ];
    const result = shortestPath(edges, [3, 3], [3, 3]);
    expect(result).toEqual([[3, 3]]);
  });
});

describe("parallel", () => {
  it("shifts X axes of vertical edges and Y axes of horizontal edges by offset, preserving border extremes", () => {
    const points: Point[] = [
      [0, 0],
      [10, 0],
      [10, 20],
    ];
    const result = parallel(points, 2);
    expect(result).toEqual([
      [0, 2],
      [12, 2],
      [12, 20],
    ]);
  });

  it("does not mutate the original points array", () => {
    const points: Point[] = [
      [0, 0],
      [10, 0],
      [10, 20],
    ];
    const copy = points.map((p) => [...p]);
    parallel(points, 5);
    expect(points).toEqual(copy);
  });

  it("handles a single point", () => {
    const points: Point[] = [[5, 5]];
    const result = parallel(points, 3);
    expect(result).toEqual([[5, 5]]);
  });

  it("handles horizontal line", () => {
    const points: Point[] = [
      [0, 0],
      [10, 0],
    ];
    const result = parallel(points, 4);
    expect(result).toEqual([
      [0, 4],
      [10, 4],
    ]);
  });

  it("handles vertical line", () => {
    const points: Point[] = [
      [5, 0],
      [5, 10],
    ];
    const result = parallel(points, 3);
    expect(result).toEqual([
      [8, 0],
      [8, 10],
    ]);
  });
});
