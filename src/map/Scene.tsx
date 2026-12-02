import { networks, type State, type Kind } from "../data/model";
import { bounds, center, routePoints, stepX, stepY, margin } from "./geometry";
import { Building } from "./Building";
export type Layers = {
  plots: boolean;
  firms: boolean;
  labels: boolean;
  roads: boolean;
  proposed: boolean;
  confirmed: boolean;
  kinds: Kind[];
};
export const initialLayers: Layers = {
  plots: true,
  firms: true,
  labels: true,
  roads: true,
  proposed: true,
  confirmed: true,
  kinds: Object.keys(networks) as Kind[],
};
export type MapFilter = {
  company: string;
  direction: string;
  context: boolean;
};
export const allCompanies: MapFilter = {
  company: "",
  direction: "Both",
  context: true,
};
export function visibleRoutes(s: State, l: Layers, f: MapFilter) {
  return s.routes.filter(
    (r) =>
      r.status !== "Cancelled" &&
      l.kinds.includes(r.kind) &&
      (r.status === "Confirmed" ? l.confirmed : l.proposed) &&
      (!f.company ||
        (f.direction !== "Inputs" && r.supplier === f.company) ||
        (f.direction !== "Outputs" && r.receiver === f.company)),
  );
}
export function Scene({
  state: s,
  layers: l,
  filter: f = allCompanies,
  selected,
  onPlot,
  onRoute,
  transparent = false,
  amounts = false,
}: {
  state: State;
  layers: Layers;
  filter?: MapFilter;
  selected?: number | null;
  onPlot?: (x: number) => void;
  onRoute?: (x: string) => void;
  transparent?: boolean;
  amounts?: boolean;
}) {
  const [w, h] = bounds(s.plots),
    routes = visibleRoutes(s, l, f);
  const shown = new Set([
    f.company,
    ...routes.flatMap((r) => [r.supplier, r.receiver]),
  ]);
  return (
    <g fontFamily="Arial, sans-serif">
      <defs>
        <pattern id="grid" width="9" height="9" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r=".75" fill="#9baa96" />
        </pattern>
        <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse">
          <path d="M0 7L7 0" stroke="#cfdbbf" strokeWidth="1" />
        </pattern>
        {Object.entries(networks).map(([k, [, c]]) => (
          <marker
            key={k}
            id={"tip-" + k}
            viewBox="0 0 6 6"
            refX="5"
            refY="3"
            markerWidth="4"
            markerHeight="4"
            orient="auto"
          >
            <path d="M0 0L6 3L0 6z" fill={c} />
          </marker>
        ))}
      </defs>
      {!transparent && (
        <>
          <rect width={w} height={h} fill="#e9eede" />
          <rect width={w} height={h} fill="url(#grid)" opacity=".55" />
        </>
      )}
      {l.roads && (
        <g fill="none" stroke="#c1c8b7">
          {["wide", "narrow", "middle"].map((style, i) => (
            <g
              key={style}
              stroke={["#b8c2b0", "#d9ddcf", "#f9f9ee"][i]}
              strokeWidth={[13, 11, 1][i]}
              strokeDasharray={i === 2 ? "5 5" : undefined}
            >
              {Array.from(
                { length: Math.round((w - 2 * margin) / stepX) + 1 },
                (_, x) => (
                  <path
                    key={x}
                    d={`M${margin + x * stepX} ${margin}V${h - margin}`}
                  />
                ),
              )}
              {Array.from(
                { length: Math.round((h - 2 * margin) / stepY) + 1 },
                (_, y) => (
                  <path
                    key={y}
                    d={`M${margin} ${margin + y * stepY}H${w - margin}`}
                  />
                ),
              )}
            </g>
          ))}
        </g>
      )}
      {s.plots.map((p) => {
        const [x, y] = center(p);
        const co = s.companies.find((c) => c.plot_id === p.id);
        const c =
          co && (!f.company || f.context || shown.has(co.id)) ? co : null;
        return (
          <g
            key={p.id}
            transform={`translate(${x} ${y})`}
            onClick={() => onPlot?.(p.id)}
            role={onPlot ? "button" : undefined}
            tabIndex={onPlot ? 0 : undefined}
            aria-label={
              "Plot " +
              p.row_no +
              "," +
              p.col_no +
              (c ? " · " + c.name : " · available")
            }
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onPlot?.(p.id);
              }
            }}
          >
            <title>
              {c?.name ?? "Available"} · Plot ({p.row_no},{p.col_no})
            </title>
            {l.plots && (
              <>
                <rect
                  x="-46"
                  y="-30"
                  width="92"
                  height="60"
                  rx="3"
                  stroke={
                    selected === p.id ? "#087156" : c ? "#a1af9a" : "#b7c5aa"
                  }
                  strokeWidth={selected === p.id ? 3 : 1}
                  fill={c ? "#d7dfcd" : "url(#hatch)"}
                />
                {!c && <path d="M-4 0h8M0 -4v8" stroke="#9eac90" />}
              </>
            )}
            {c && l.firms && <Building code={c.id} />}
            {l.labels && (
              <text
                x="-41"
                y={c ? -17 : 23}
                fill="#405848"
                fontSize="8.5"
                fontWeight="bold"
              >
                {c?.id ?? p.row_no + "." + p.col_no}
              </text>
            )}
          </g>
        );
      })}
      {routes.map((r) => {
        const pts = routePoints(s, r);
        if (!pts.length) return null;
        const p = pts.map((n) => n.join(",")).join(" "),
          c = networks[r.kind][1];
        return (
          <g
            key={r.id}
            onClick={() => onRoute?.(r.id)}
            style={{ cursor: onRoute ? "pointer" : undefined }}
          >
            <title>
              {networks[r.kind][0]} · {r.supplier} → {r.receiver} · {r.status}
            </title>
            <polyline
              points={p}
              stroke="transparent"
              strokeWidth="7"
              fill="none"
            />
            <polyline
              points={p}
              stroke={c}
              strokeWidth={r.status === "Confirmed" ? 2.8 : 1.75}
              strokeDasharray={
                r.kind === "solid"
                  ? "5 3"
                  : r.status === "Confirmed"
                    ? undefined
                    : "7 2"
              }
              strokeLinejoin="round"
              fill="none"
              markerEnd={"url(#tip-" + r.kind + ")"}
              pointerEvents="none"
            />
            {r.kind === "heat" && r.technical.return === "Yes" && (
              <polyline
                points={p}
                transform="translate(2 2)"
                stroke={c}
                opacity=".7"
                strokeWidth="1"
                fill="none"
              />
            )}
            {amounts && (
              <text x={pts[1][0]} y={pts[1][1] - 3} fontSize="8" fill="#263c34">
                {s.exchanges
                  .filter((e) =>
                    s.route_links.some(
                      (k) => k.route_id === r.id && k.exchange_id === e.id,
                    ),
                  )
                  .map((e) =>
                    e.quantity === null
                      ? "? " + e.unit
                      : e.quantity + " " + e.unit,
                  )
                  .join(" / ")}
              </text>
            )}
          </g>
        );
      })}
      <g transform={`translate(${w - 16},16)`} fill="#385945">
        <text textAnchor="middle" y="0" fontSize="8" fontWeight="bold">
          N
        </text>
        <path d="M0 2l-3 9 3-2 3 2z" />
      </g>
    </g>
  );
}
