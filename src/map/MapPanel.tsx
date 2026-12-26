import { useRef, useState, type PointerEvent } from "react";
import { Link } from "react-router-dom";
import {
  Maximize,
  Minus,
  Plus,
  Scan,
  Layers3,
  MapPin,
  ExternalLink,
} from "lucide-react";
import { usePark } from "../data/store";
import { networks, type Kind } from "../data/model";
import { Scene, initialLayers, visibleRoutes, type Layers } from "./Scene";
import { bounds, routeLength } from "./geometry";
import { totalArea, counts, sites } from "./park";
import { Assignment, claim } from "./Assignment";
import { warnings } from "./siting";
import { siteFor } from "./park";
import { SitingKey } from "./SitingKey";
import { inventory } from "../data/balances";

import { Field, SubmitForm, Tag } from "../features/ui";
export function LayerControls({
  l,
  set,
}: {
  l: Layers;
  set: (l: Layers) => void;
}) {
  return (
    <div className="layers">
      {(
        [
          "firms",
          "plots",
          "roads",
          "labels",
          "areas",
          "geography",
          "recommendations",
          "violations",
          "proposed",
          "confirmed",
        ] as const
      ).map((k, i) => (
        <label key={k}>
          <input
            type="checkbox"
            checked={l[k]}
            onChange={(e) => set({ ...l, [k]: e.target.checked })}
          />
          {
            [
              "Companies",
              "Parcels",
              "Corridors",
              "Labels",
              "Areas",
              "Geography",
              "Siting recommendations",
              "Siting violations",
              "Proposals",
              "Confirmed",
            ][i]
          }
        </label>
      ))}
      {Object.entries(networks).map(([k, [name, c]]) => (
        <label key={k}>
          <input
            type="checkbox"
            checked={l.kinds.includes(k as Kind)}
            onChange={(e) =>
              set({
                ...l,
                kinds: e.target.checked
                  ? [...l.kinds, k as Kind]
                  : l.kinds.filter((t) => t !== k),
              })
            }
          />
          <i style={{ background: c }} />
          {name}
        </label>
      ))}
    </div>
  );
}
export function MapPanel({ compact = false }: { compact?: boolean }) {
  const { state, member, sample } = usePark(),
    [layers, setLayers] = useState(initialLayers),
    [show, setShow] = useState(false),
    [plot, setPlot] = useState<number | null>(null),
    [route, setRoute] = useState(""),
    [focus, setFocus] = useState(""),
    [direction, setDirection] = useState("Both"),
    [zoom, setZoom] = useState(1),
    [pan, setPan] = useState([0, 0]);
  const box = useRef<HTMLDivElement>(null),
    drag = useRef<{ x: number; y: number; pan: number[] } | null>(null),
    touch = useRef(new Map<number, [number, number]>()),
    pinch = useRef(0),
    moved = useRef(false);
  const [w, h] = bounds();
  const vb = [
    (w - w / zoom) / 2 + pan[0],
    (h - h / zoom) / 2 + pan[1],
    w / zoom,
    h / zoom,
  ];
  const filter = { company: focus, direction, context: true };
  const displayed = visibleRoutes(state, layers, filter).filter(
    (r) => routeLength(state, r) !== null,
  );
  const site = siteFor(plot),
    c =
      plot === null
        ? undefined
        : state.companies.find((c) => c.plot_id === plot),
    p = state.plots.find((p) => p.id === plot),
    r = displayed.find((x) => x.id === route);
  const adjust = (n: number) =>
    setZoom((z) => Math.max(0.7, Math.min(4, z * n)));
  const target = state.companies.find((c) => c.id === focus);
  const own = member?.company_id ?? (sample ? "C2" : "");
  function choose(id: string) {
    const company = state.companies.find((c) => c.id === id);
    setFocus(id);
    setDirection("Both");
    setPlot(company?.plot_id ?? null);
    setRoute("");
    setZoom(1);
    setPan([0, 0]);
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    if (!touch.current.has(e.pointerId)) return;
    touch.current.set(e.pointerId, [e.clientX, e.clientY]);
    const points = [...touch.current.values()];
    if (points.length === 2) {
      const d = Math.hypot(
        points[0][0] - points[1][0],
        points[0][1] - points[1][1],
      );
      if (pinch.current) adjust(d / pinch.current);
      pinch.current = d;
      moved.current = true;
      return;
    }
    if (!drag.current) return;
    const dx = e.clientX - drag.current.x,
      dy = e.clientY - drag.current.y;
    if (Math.abs(dx) + Math.abs(dy) < 5) return;
    moved.current = true;
    const scale =
      Math.min(
        e.currentTarget.clientWidth / w,
        e.currentTarget.clientHeight / h,
      ) * zoom;
    setPan([
      drag.current.pan[0] - dx / scale,
      drag.current.pan[1] - dy / scale,
    ]);
  }
  function end(e: PointerEvent<SVGSVGElement>) {
    touch.current.delete(e.pointerId);
    pinch.current = 0;
    drag.current = null;
  }
  return (
    <section className="panel map-panel" ref={box}>
      <div className="panelhead">
        <div>
          <MapPin size={18} />
          <h2>{compact ? "Industrial park map" : "Park layout"}</h2>
        </div>
        {compact ? (
          <Link to="/map">
            Open map <ExternalLink size={14} />
          </Link>
        ) : (
          <button aria-expanded={show} onClick={() => setShow(!show)}>
            <Layers3 size={15} />
            Layers
          </button>
        )}
      </div>
      {!compact && (
        <div className="focusbar">
          <select
            aria-label="Focus company"
            value={focus}
            onChange={(e) => choose(e.target.value)}
          >
            <option value="">Entire park</option>
            {state.companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.id} · {c.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Inspect route"
            value={r?.id ?? ""}
            onChange={(e) => {
              setRoute(e.target.value);
              setPlot(null);
            }}
          >
            <option value="">Inspect route ({displayed.length})</option>
            {displayed.map((item, i) => (
              <option value={item.id} key={item.id}>
                {i + 1} · {item.supplier} → {item.receiver} ·{" "}
                {networks[item.kind][0]}
              </option>
            ))}
          </select>
          {own && (
            <button onClick={() => choose(own)}>
              Show my company{sample ? " · ITERUM (sample)" : ""}
            </button>
          )}
          {focus && (
            <select
              aria-label="Flow direction"
              value={direction}
              onChange={(e) => {
                setRoute("");
                setDirection(e.target.value);
              }}
            >
              {["Both", "Inputs", "Outputs"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          )}
        </div>
      )}
      {show && (
        <LayerControls
          l={layers}
          set={(v) => {
            setRoute("");
            setLayers(v);
          }}
        />
      )}
      <div className="mapbox">
        <svg
          aria-label="Interactive industrial park map"
          viewBox={vb.join(" ")}
          onWheel={(e) => adjust(e.deltaY < 0 ? 1.09 : 1 / 1.09)}
          onPointerDown={(e) => {
            touch.current.set(e.pointerId, [e.clientX, e.clientY]);
            moved.current = false;
            drag.current = { x: e.clientX, y: e.clientY, pan };
          }}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
          onPointerLeave={end}
        >
          <Scene
            state={state}
            layers={layers}
            filter={filter}
            activeRoute={r?.id}
            selected={plot}
            onPlot={(id) => {
              if (!moved.current) {
                setPlot(id);
                setRoute("");
              }
            }}
            onRoute={(id) => {
              if (!moved.current) {
                setRoute(id);
                setPlot(null);
              }
            }}
          />
        </svg>
        <div className="maptools">
          {[
            [Plus, "Zoom in", () => adjust(1.25)],
            [Minus, "Zoom out", () => adjust(0.8)],
            [
              Scan,
              "Center map",
              () => {
                setZoom(1);
                setPan([0, 0]);
              },
            ],
            [
              Maximize,
              "Full screen",
              () => {
                if (document.fullscreenElement) void document.exitFullscreen();
                else void box.current?.requestFullscreen();
              },
            ],
          ].map(([Icon, name, fn]) => {
            const I = Icon as typeof Plus;
            return (
              <button
                key={String(name)}
                title={String(name)}
                aria-label={String(name)}
                onClick={fn as () => void}
              >
                <I size={16} />
              </button>
            );
          })}
        </div>
      </div>
      <div className="maplegend">
        <span>
          <i className="occupied" />
          Occupied
        </span>
        <span>
          <i className="available" />
          Available
        </span>
        <span className="mono">
          {sites.length} plots · {totalArea.toFixed(1)} ha · S {counts.S} · M{" "}
          {counts.M} · L {counts.L}
        </span>
      </div>
      {!compact && (
        <div className="network-key">
          {Object.entries(networks)
            .filter(([k]) => layers.kinds.includes(k as Kind))
            .map(([k, [n, color]]) => (
              <span key={k}>
                <i
                  style={{
                    borderTop:
                      "3px " +
                      (k === "solid" ? "dashed" : "solid") +
                      " " +
                      color,
                  }}
                />
                {n}
              </span>
            ))}
        </div>
      )}
      {target && (
        <details className="inspect">
          <summary>{target.name} · agreements and balances</summary>
          {!target.plot_id && <p>Location unassigned</p>}
          {state.exchanges
            .filter(
              (e) =>
                (e.supplier === focus && direction !== "Inputs") ||
                (e.receiver === focus && direction !== "Outputs"),
            )
            .map((e) => (
              <p key={e.id}>
                {e.supplier} → {e.receiver} · {e.resource} · {e.quantity ?? "?"}{" "}
                {e.unit} · {e.status}
              </p>
            ))}
          {inventory(state, focus).map(({ p, available }) => (
            <p key={p.id}>
              Available · {p.resource} · {available ?? "Unknown"} {p.unit}
            </p>
          ))}
          <Link to={"/companies/" + focus}>View profile</Link> ·{" "}
          <Link to="/agreements">Agreements</Link> ·{" "}
          <Link to="/balances">Balances</Link>
        </details>
      )}
      {(r || p) && (
        <div className="inspect">
          <div className="spread">
            <strong>
              {r ? networks[r.kind][0] : (c?.name ?? "Available parcel")}
            </strong>
            <button
              onClick={() => {
                setPlot(null);
                setRoute("");
              }}
            >
              Close
            </button>
          </div>
          {r ? (
            <>
              <p>
                {r.supplier} → {r.receiver} · {r.status} ·{" "}
                {routeLength(state, r)?.toFixed(0) ?? "Unknown"} map units
              </p>
              {state.exchanges
                .filter((e) =>
                  state.route_links.some(
                    (k) => k.route_id === r.id && k.exchange_id === e.id,
                  ),
                )
                .map((e) => (
                  <p key={e.id}>
                    {e.resource} · {e.quantity ?? "?"} {e.unit} · Agreement:{" "}
                    {e.status}
                  </p>
                ))}
              <Link to={"/infrastructure?route=" + r.id}>
                Inspect infrastructure
              </Link>
            </>
          ) : (
            <>
              <p>
                {site?.label} · {site?.size} · {site?.area.toFixed(1)} ha ·{" "}
                {site?.zone} {c && " · " + c.activity}
              </p>
              {site &&
                c &&
                warnings(c.id, site).map((message) => (
                  <p key={message} className="warning">
                    {message}
                  </p>
                ))}
              {c ? (
                <Link to={"/companies/" + c.id}>Company profile</Link>
              ) : (
                member?.company_id &&
                member.role !== "company_member" &&
                !sample && (
                  <SubmitForm
                    label="Assign my company here"
                    key={plot}
                    action={(f) => claim(member.company_id!, plot, f)}
                  >
                    <Field label="Assignment">
                      <Tag>{member.company_id}</Tag>
                    </Field>
                    <Assignment company={member.company_id} plot={plot} />
                  </SubmitForm>
                )
              )}
            </>
          )}
        </div>
      )}
      {!compact && layers.recommendations && <SitingKey />}
      {!compact && (
        <div className="panelfoot">
          <Link
            to={
              "/export?view=" +
              encodeURIComponent(vb.join(" ")) +
              "&layers=" +
              encodeURIComponent(JSON.stringify(layers)) +
              "&company=" +
              encodeURIComponent(focus) +
              "&direction=" +
              direction
            }
          >
            Export current view
          </Link>
        </div>
      )}
    </section>
  );
}
