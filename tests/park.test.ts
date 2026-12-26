import { describe, it, expect } from "vitest";
import { sites, totalArea, counts } from "../src/map/park";

describe("park", () => {
  it("sites labels match L1..L17", () => {
    expect(sites.map((p) => p.label)).toEqual([
      "L1",
      "L2",
      "L3",
      "L4",
      "L5",
      "L6",
      "L7",
      "L8",
      "L9",
      "L10",
      "L11",
      "L12",
      "L13",
      "L14",
      "L15",
      "L16",
      "L17",
    ]);
  });

  it("sites areas match expected values and totalArea is 35", () => {
    expect(sites.map((p) => p.area)).toEqual([
      1, 1.2, 2.3, 1.6, 1.7, 3.3, 1.3, 1.1, 2.5, 1.2, 1.2, 2.9, 1.9, 1.8, 4,
      2.9, 3.1,
    ]);
    expect(totalArea).toBe(35);
  });

  it("counts {S:6,M:8,L:3} and zones are correct", () => {
    expect(counts).toEqual({ S: 6, M: 8, L: 3 });
    const village = sites
      .filter((p) => p.zone === "Village edge")
      .map((p) => p.label);
    expect(village).toEqual(["L1", "L2", "L4"]);
    const lowGround = sites
      .filter((p) => p.zone === "Low ground")
      .map((p) => p.label);
    expect(lowGround).toEqual(["L10", "L12", "L15"]);
    const substation = sites
      .filter((p) => p.zone === "Substation")
      .map((p) => p.label);
    expect(substation).toEqual(["L7", "L8", "L9"]);
  });
});
it("keeps plots distinct and applies the official thresholds", () => {
  expect(new Set(sites.map((p) => p.id)).size).toBe(17);
  for (const [i, p] of sites.entries()) {
    expect(p.size).toBe(p.area < 1.5 ? "S" : p.area < 3 ? "M" : "L");
    for (const q of sites.slice(i + 1))
      expect(
        p.x + p.w <= q.x ||
          q.x + q.w <= p.x ||
          p.y + p.h <= q.y ||
          q.y + q.h <= p.y,
      ).toBe(true);
  }
});
