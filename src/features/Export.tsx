import { useState, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { Download } from "lucide-react";
import { usePark } from "../data/store";
import { Scene, initialLayers, visibleRoutes, type Layers } from "../map/Scene";
import { LayerControls } from "../map/MapPanel";
import { bounds, routePoints } from "../map/geometry";
import { networks, type Kind } from "../data/model";
import { siteFor } from "../map/park";
import { Heading, Field } from "./ui";
export function ExportCenter() {
  const { state, sample } = usePark(),
    [params] = useSearchParams();
  const [company, setCompany] = useState(
      state.companies.some((c) => c.id === params.get("company"))
        ? params.get("company")!
        : "",
    ),
    [direction, setDirection] = useState(
      ["Inputs", "Outputs"].includes(params.get("direction") ?? "")
        ? params.get("direction")!
        : "Both",
    ),
    [context, setContext] = useState(true),
    [layers, setLayers] = useState<Layers>(() => {
      try {
        const v = JSON.parse(params.get("layers") || "null");
        if (
          v &&
          Array.isArray(v.kinds) &&
          v.kinds.every(
            (k: unknown) => typeof k === "string" && Object.hasOwn(networks, k),
          ) &&
          Object.keys(initialLayers).every(
            (k) => k === "kinds" || typeof v[k] === "boolean",
          )
        )
          return v;
      } catch {
        /* use defaults */
      }
      return initialLayers;
    }),
    [legend, setLegend] = useState(true),
    [title, setTitle] = useState("Green Valley · Industrial park"),
    [transparent, setTransparent] = useState(false),
    [amounts, setAmounts] = useState(false),
    [width, setWidth] = useState(1920),
    [area, setArea] = useState(
      params.has("view") ? "Visible area" : "Full park",
    ),
    [error, setError] = useState("");
  const ref = useRef<SVGSVGElement>(null);
  const [w, h] = bounds(),
    filter = { company, direction, context };
  let vb = [0, 0, w, h];
  if (area === "Visible area") {
    const parsed = params.get("view")?.split(" ").map(Number);
    if (
      parsed?.length === 4 &&
      parsed.every(Number.isFinite) &&
      parsed[2] > 0 &&
      parsed[3] > 0
    )
      vb = parsed;
  }
  const routes = visibleRoutes(state, layers, filter).filter(
    (r) => routePoints(state, r).length > 0,
  );
  if (area === "Company connections" && company) {
    const ids = new Set([
      company,
      ...routes.flatMap((r) => [r.supplier, r.receiver]),
    ]);
    const points = [
      ...state.plots
        .filter((p) =>
          state.companies.some((c) => ids.has(c.id) && c.plot_id === p.id),
        )
        .flatMap((p) => {
          const a = siteFor(p.id)!;
          return [
            [a.x, a.y],
            [a.x + a.w, a.y + a.h],
          ];
        }),
      ...routes.flatMap((r) => routePoints(state, r)),
    ];
    if (points.length) {
      const xs = points.map((p) => p[0]),
        ys = points.map((p) => p[1]);
      vb = [
        Math.min(...xs) - 55,
        Math.min(...ys) - 40,
        Math.max(...xs) - Math.min(...xs) + 110,
        Math.max(...ys) - Math.min(...ys) + 80,
      ];
    }
  }
  const legendKinds = Object.entries(networks).filter(([k]) =>
    layers.kinds.some((item) => item === k),
  );
  const quantities = amounts
    ? routes.flatMap((r) =>
        state.exchanges
          .filter((e) =>
            state.route_links.some(
              (k) => k.route_id === r.id && k.exchange_id === e.id,
            ),
          )
          .map((e) => [
            r.supplier + " → " + r.receiver,
            networks[r.kind][0],
            e.resource,
            (e.quantity ?? "?") + " " + e.unit,
            e.status,
          ]),
      )
    : [];
  const footer = legend ? 88 + Math.ceil(legendKinds.length / 3) * 17 : 0,
    top = title ? 38 : 12,
    total = h + top + footer + 24 + quantities.length * 19;
  async function save(png: boolean) {
    try {
      setError("");
      if (
        !ref.current ||
        width < 320 ||
        width > 7680 ||
        !Number.isInteger(width)
      )
        throw Error("Choose a width between 320 and 7680 pixels.");
      const node = ref.current.cloneNode(true) as SVGSVGElement;
      node.setAttribute("width", String(width));
      node.setAttribute("height", String(Math.round((width * total) / w)));
      const blob = new Blob([new XMLSerializer().serializeToString(node)], {
        type: "image/svg+xml;charset=utf-8",
      });
      let url = URL.createObjectURL(blob);
      try {
        if (png) {
          const img = new Image();
          img.src = url;
          await img.decode();
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = Math.round((width * total) / w);
          canvas
            .getContext("2d")!
            .drawImage(img, 0, 0, canvas.width, canvas.height);
          const raster = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve),
          );
          if (!raster) throw Error("Image export failed.");
          URL.revokeObjectURL(url);
          url = URL.createObjectURL(raster);
        }
        const a = document.createElement("a");
        a.href = url;
        a.download =
          "green-valley-" +
          (company
            ? company + "-" + direction.toLowerCase()
            : layers.kinds.length === 1
              ? layers.kinds[0] + "-network"
              : !layers.kinds.length
                ? "siting"
                : !layers.proposed
                  ? "confirmed-exchanges"
                  : "full-map") +
          (png ? ".png" : ".svg");
        a.click();
      } finally {
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      }
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <>
      <Heading
        title="Export center"
        sub="Prepare a map for your report or presentation."
      />
      <div className="two">
        <section className="panel pad form">
          <h2>Export settings</h2>
          <Field label="Export scope">
            <select
              value=""
              onChange={(e) => {
                const k = e.target.value;
                setCompany("");
                setDirection("Both");
                setArea("Full park");
                setLayers(
                  k === "all"
                    ? initialLayers
                    : k === "rules"
                      ? { ...initialLayers, kinds: [] }
                      : k
                        ? { ...initialLayers, kinds: [k as Kind] }
                        : initialLayers,
                );
              }}
            >
              <option value="" disabled>
                Choose preset
              </option>
              <option value="all">Full park</option>
              <option value="rules">
                Siting recommendations and violations
              </option>
              {Object.entries(networks).map(([k, [n]]) => (
                <option key={k} value={k}>
                  {n}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Company">
            <select
              value={company}
              onChange={(e) => {
                setCompany(e.target.value);
                if (!e.target.value) setArea("Full park");
              }}
            >
              <option value="">Entire park</option>
              {state.companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Connections">
            <select
              value={direction}
              onChange={(e) => setDirection(e.target.value)}
            >
              {["Both", "Inputs", "Outputs"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </Field>
          <Field label="Map area">
            <select value={area} onChange={(e) => setArea(e.target.value)}>
              <option>Full park</option>
              {company && <option>Company connections</option>}
              {params.has("view") && <option>Visible area</option>}
            </select>
          </Field>
          <Field label="Title">
            <input
              value={title}
              maxLength={70}
              onChange={(e) => setTitle(e.target.value)}
            />
          </Field>
          <Field label="Width in pixels">
            <input
              type="number"
              list="widths"
              value={width}
              onChange={(e) => setWidth(Number(e.target.value))}
            />
            <datalist id="widths">
              <option>1920</option>
              <option>3840</option>
            </datalist>
          </Field>
          {[
            [context, setContext, "Show other companies"],
            [legend, setLegend, "Include legend"],
            [transparent, setTransparent, "Transparent background"],
            [amounts, setAmounts, "Show quantities"],
          ].map(([v, set, t]) => (
            <label key={String(t)}>
              <input
                type="checkbox"
                checked={!!v}
                onChange={(e) =>
                  (set as (v: boolean) => void)(e.target.checked)
                }
              />{" "}
              {String(t)}
            </label>
          ))}
          <details>
            <summary>Map layers</summary>
            <LayerControls l={layers} set={setLayers} />
          </details>
        </section>
        <section className="panel pad">
          <h2>Image preview</h2>
          <svg
            ref={ref}
            xmlns="http://www.w3.org/2000/svg"
            viewBox={`0 0 ${w} ${total}`}
            width="100%"
            fontFamily="Arial,sans-serif"
          >
            {!transparent && <rect width={w} height={total} fill="white" />}
            {title && (
              <text x="12" y="23" fontSize="16" fill="#163c32">
                {title}
              </text>
            )}
            <svg y={top} width={w} height={h} viewBox={vb.join(" ")}>
              <Scene
                state={state}
                filter={filter}
                layers={layers}
                transparent={true}
              />
            </svg>
            <text x="12" y={top + h + 15} fontSize="11" fill="#40594e">
              {sample ? "Sample park · " : ""}
              Not to scale · Thin lines: proposals · Bold lines: confirmed
            </text>
            {legend && (
              <g transform={`translate(12,${top + h + 34})`}>
                <g
                  transform={
                    "translate(0," +
                    (Math.ceil(legendKinds.length / 3) * 17 + 8) +
                    ")"
                  }
                  fontSize="13"
                  fill="#204332"
                >
                  <text>
                    S &lt; 1.5 ha · M 1.5 to &lt; 3 ha · L ≥ 3 ha · Arrow shows
                    flow direction
                  </text>
                  {layers.recommendations && (
                    <text y="19">
                      Low ground · Prefer C2 | Village edge · Avoid C2, B2, A4 |
                      Substation · Prefer C3
                    </text>
                  )}
                  {layers.violations && (
                    <text y="38" fill="#a22823">
                      Red outline · Siting exception, justification required ·
                      No automatic cost
                    </text>
                  )}
                </g>
                {legendKinds.map(([k, [n, c]], i) => (
                  <g
                    key={k}
                    transform={`translate(${(i % 3) * 290},${Math.floor(i / 3) * 17})`}
                  >
                    <path
                      d="M0 -3h20"
                      stroke={c}
                      strokeWidth="3"
                      strokeDasharray={k === "solid" ? "5 3" : undefined}
                    />
                    <text x="26" fontSize="11" fill="#304d40">
                      {n}
                    </text>
                  </g>
                ))}
              </g>
            )}
            {quantities.map((cells, i) => (
              <g
                key={i}
                transform={
                  "translate(12," + (top + h + footer + 34 + 19 * i) + ")"
                }
                fill="#204332"
                fontSize="12"
              >
                {cells.map((t, j) => (
                  <text
                    key={j}
                    x={[0, 95, 285, 565, 730][j]}
                    textLength={
                      t.length > [12, 24, 36, 21, 19][j]
                        ? [86, 180, 270, 152, 145][j]
                        : undefined
                    }
                    lengthAdjust="spacingAndGlyphs"
                  >
                    {t}
                  </text>
                ))}
              </g>
            ))}
          </svg>
          <div className="actions">
            <button className="primary" onClick={() => void save(true)}>
              <Download size={15} />
              Download PNG
            </button>
            <button onClick={() => void save(false)}>Download SVG</button>
          </div>
          {error && <p role="alert">{error}</p>}
        </section>
      </div>
    </>
  );
}
