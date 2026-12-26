// Professor's diagram. Coordinates are SVG units, not a physical scale.
// Area in tenths of a hectare, x, y, width, height.
const data = [
  [10, 99, 103, 92, 83],
  [12, 199, 94, 97, 92],
  [23, 99, 199, 197, 87],
  [16, 317, 77, 119, 100],
  [17, 444, 72, 122, 105],
  [33, 317, 186, 249, 100],
  [13, 584, 90, 101, 96],
  [11, 693, 98, 96, 88],
  [25, 584, 195, 205, 91],
  [12, 99, 312, 96, 97],
  [12, 204, 312, 92, 97],
  [29, 99, 417, 197, 114],
  [19, 317, 312, 123, 119],
  [18, 448, 312, 118, 119],
  [40, 317, 439, 249, 123],
  [29, 584, 312, 205, 110],
  [31, 584, 435, 205, 113],
];
export type Site = {
  id: number;
  label: string;
  area: number;
  size: "S" | "M" | "L";
  zone: "Village edge" | "Low ground" | "Substation" | "Standard";
  x: number;
  y: number;
  w: number;
  h: number;
};
export const sites: Site[] = data.map(([a, x, y, w, h], i) => {
  const n = i + 1;
  return {
    id: 100 + n,
    label: "L" + n,
    area: a / 10,
    size: a < 15 ? "S" : a < 30 ? "M" : "L",
    zone: [1, 2, 4].includes(n)
      ? "Village edge"
      : [7, 8, 9].includes(n)
        ? "Substation"
        : [10, 12, 15].includes(n)
          ? "Low ground"
          : "Standard",
    x,
    y,
    w,
    h,
  };
});
export const totalArea = data.reduce((sum, [a]) => sum + a, 0) / 10;
export const counts = sites.reduce(
  (counts, p) => {
    counts[p.size]++;
    return counts;
  },
  { S: 0, M: 0, L: 0 },
);
export const siteFor = (id?: number | null) => sites.find((p) => p.id === id);
