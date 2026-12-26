import { networks, type State, type Kind } from "../data/model";
import { accesses, serviceEdges, bounds, routePoints } from "./geometry";
import { Landscape } from "./Landscape";
import { sites } from "./park";
import { warnings } from "./siting";
import { Building } from "./Building";
export type Layers = {
  areas: boolean;
  geography: boolean;
  recommendations: boolean;
  violations: boolean;
  plots: boolean;
  firms: boolean;
  labels: boolean;
  roads: boolean;
  proposed: boolean;
  confirmed: boolean;
  kinds: Kind[];
};
export const initialLayers: Layers = {
  areas: true,
  geography: true,
  recommendations: true,
  violations: true,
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
  activeRoute,
  onPlot,
  onRoute,
  transparent = false,
}: {
  state: State;
  layers: Layers;
  filter?: MapFilter;
  selected?: number | null;
  activeRoute?: string;
  onPlot?: (x: number) => void;
  onRoute?: (x: string) => void;
  transparent?: boolean;
}) {
  const [w, h] = bounds(),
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
        {Object.entries(networks).map(([k, [, c]]) => (
          <marker
            key={k}
            id={"tip-" + k}
            viewBox="0 0 6 6"
            refX="5"
            refY="3"
            markerWidth="5"
            markerHeight="5"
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
      <Landscape roads={l.roads} geography={l.geography} />
      {l.roads && (
        <g stroke="#98b09d" strokeWidth="2" fill="none">
          {[...accesses, ...serviceEdges].map(([[x, y], [a, b]], i) => (
            <path key={i} d={"M" + x + " " + y + "L" + a + " " + b} />
          ))}
        </g>
      )}
      {sites.map((p) => {
        const co = s.companies.find((c) => c.plot_id === p.id);
        const c =
          co && (!f.company || f.context || shown.has(co.id)) ? co : null;
        const title =
          "Plot " +
          p.label +
          " · " +
          (c?.name ?? (co ? "Occupied" : "Available"));
        const issues = l.violations && c ? warnings(c.id, p) : [];
        const active = selected === p.id || c?.id === f.company;
        const mid = p.w / 2;
        return (
          <g
            opacity={co && f.company && !shown.has(co.id) ? 0.4 : 1}
            key={p.id}
            transform={`translate(${p.x} ${p.y})`}
            onClick={() => onPlot?.(p.id)}
            role={onPlot ? "button" : undefined}
            tabIndex={onPlot ? 0 : undefined}
            aria-label={title}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onPlot?.(p.id);
              }
            }}
          >
            <title>
              {title} · {p.area.toFixed(1)} ha · {p.zone}
            </title>
            {l.plots && (
              <rect
                width={p.w}
                height={p.h}
                rx="4"
                fill={active ? "#c3ead9" : co ? "#d3e2d4" : "#fafcf3"}
                stroke={
                  issues.length
                    ? "#b32927"
                    : active
                      ? "#006649"
                      : co
                        ? "#75a18b"
                        : "#a1b99d"
                }
                strokeWidth={active || issues.length ? 3 : 1}
              />
            )}
            {(l.labels || l.areas || l.recommendations) && (
              <g fill="#183f36">
                {l.labels && (
                  <text x="6" y="16" fontSize="13" fontWeight="bold">
                    {p.label}
                  </text>
                )}
                {l.areas && (
                  <text x={p.w - 5} y="16" textAnchor="end" fontSize="10.5">
                    {p.size} · {p.area.toFixed(1)} ha
                  </text>
                )}
                {l.recommendations && (
                  <text
                    x={mid}
                    textAnchor="middle"
                    y={p.h - 7}
                    fontSize="10.5"
                    fontWeight="bold"
                    fill="#41692e"
                  >
                    {p.zone}
                  </text>
                )}
              </g>
            )}
            {issues.length > 0 && (
              <g transform={`translate(${p.w - 13} 32)`}>
                <title>{issues.join(" ")}</title>
                <circle r="9" fill="#b32927" />
                <text y="5" textAnchor="middle" fill="white" fontWeight="bold">
                  !
                </text>
              </g>
            )}
            {l.firms && c && (
              <g
                transform={`translate(${mid} ${p.h / 2 - 6}) scale(${Math.min(1, (p.h - 53) / 44)})`}
              >
                <Building code={c.id} />
              </g>
            )}
            {(l.labels || l.firms) && (
              <text
                x={mid}
                textAnchor="middle"
                y={c && l.firms ? p.h - 22 : p.h / 2 + 4}
                fontWeight="bold"
                fontSize="12"
                fill="#164b40"
              >
                {c && l.firms
                  ? c.id
                  : l.labels
                    ? co
                      ? "Occupied"
                      : "Available"
                    : ""}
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
            opacity={activeRoute && activeRoute !== r.id ? 0.16 : 1}
            key={r.id}
            onClick={() => onRoute?.(r.id)}
            style={{ cursor: onRoute ? "pointer" : undefined }}
          >
            <title>
              {s.exchanges
                .filter((e) =>
                  s.route_links.some(
                    (k) => k.route_id === r.id && k.exchange_id === e.id,
                  ),
                )
                .map(
                  (e) => e.resource + " " + (e.quantity ?? "?") + " " + e.unit,
                )
                .join(", ")}{" "}
              · {networks[r.kind][0]} · {r.supplier} → {r.receiver} · {r.status}
            </title>
            <polyline
              points={p}
              stroke="transparent"
              strokeWidth="3"
              fill="none"
            />
            <polyline
              points={p}
              stroke={c}
              strokeWidth={
                activeRoute === r.id ? 2.6 : r.status === "Confirmed" ? 2 : 1.35
              }
              strokeDasharray={r.kind === "solid" ? "5 3" : undefined}
              strokeLinejoin="round"
              fill="none"
              markerEnd={"url(#tip-" + r.kind + ")"}
              pointerEvents="none"
            />
            {r.kind.endsWith("heat") && r.technical.return === "Yes" && (
              <polyline
                points={[...pts]
                  .reverse()
                  .map(([x, y]) => [x + 1, y + 1].join(","))
                  .join(" ")}
                markerEnd={"url(#tip-" + r.kind + ")"}
                stroke={c}
                opacity=".7"
                strokeWidth="1"
                fill="none"
              />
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
