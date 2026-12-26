import { Link } from "react-router-dom";
import {
  Factory,
  Grid2X2,
  Handshake,
  GitPullRequest,
  MapPinned,
  Network,
  Layers3,
} from "lucide-react";
import { MapPanel } from "../map/MapPanel";
import { usePark } from "../data/store";
import { routeLength } from "../map/geometry";
import { Heading } from "./ui";
import { networks } from "../data/model";
export function Overview() {
  const { state, sample } = usePark();
  const occupied = state.companies.filter((c) => c.plot_id).length,
    confirmed = state.exchanges.filter((e) => e.status === "Confirmed"),
    proposals = state.exchanges.filter((e) =>
      ["Proposed", "Under negotiation"].includes(e.status),
    );
  const metrics = [
    [Factory, "Companies", state.companies.length, "Registered in the park"],
    [
      Grid2X2,
      "Occupied parcels",
      occupied,
      "Of " + state.plots.length + " available plots",
    ],
    [
      Handshake,
      "Confirmed exchanges",
      confirmed.length,
      "Bilaterally approved",
    ],
    [
      GitPullRequest,
      "Open proposals",
      proposals.length,
      "Proposed or negotiating",
    ],
  ] as const;
  const lengths = state.routes
    .filter((r) => r.status === "Proposed" || r.status === "Under negotiation")
    .map((r) => routeLength(state, r));
  return (
    <>
      <Heading
        title="Park overview"
        sub="Industrial activity, resource exchanges and shared infrastructure."
      >
        <Link className="primary btn" to="/map">
          <MapPinned size={17} />
          Explore map
        </Link>
      </Heading>
      <div className="metrics">
        {metrics.map(([Icon, label, n, note]) => (
          <section className="metric" key={label}>
            <div className="spread">
              <span>{label}</span>
              <Icon size={18} />
            </div>
            <strong>{String(n).padStart(2, "0")}</strong>
            <small>{note}</small>
          </section>
        ))}
      </div>
      <div className="overview-grid">
        <MapPanel compact />
        <section className="panel directory">
          <div className="panelhead">
            <div>
              <Factory size={18} />
              <h2>Company directory</h2>
            </div>
          </div>
          {state.companies.slice(0, 6).map((c) => (
            <Link className="company-row" to={"/companies/" + c.id} key={c.id}>
              <b className={"code zone-" + c.id[0]}>{c.id}</b>
              <div>
                <strong>{c.name}</strong>
                <small>{c.activity}</small>
              </div>
            </Link>
          ))}
          <div className="panelfoot">
            <Link to="/companies">
              View all {state.companies.length} companies
            </Link>
          </div>
        </section>
      </div>
      <div className="two">
        <section className="panel pad">
          <h2>
            <Network size={18} /> Network composition
          </h2>
          {Object.entries(networks).map(([k, [n, color]]) => {
            const count = state.routes.filter(
              (r) => r.kind === k && r.status !== "Cancelled",
            ).length;
            return (
              <div className="barrow" key={k}>
                <span>{n}</span>
                <div>
                  <i
                    style={{
                      width:
                        (count / Math.max(1, state.routes.length)) * 100 + "%",
                      background: color,
                    }}
                  />
                </div>
                <b>{count}</b>
              </div>
            );
          })}
        </section>
        <section className="panel pad">
          <h2>
            <Layers3 size={18} /> Resource activity
          </h2>
          <dl>
            {[
              ["Offers", state.posts.filter((p) => p.kind === "Offer").length],
              [
                "Requests",
                state.posts.filter((p) => p.kind === "Request").length,
              ],
              [
                "Companies without confirmed exchanges",
                state.companies.filter(
                  (c) =>
                    !confirmed.some((e) =>
                      [e.supplier, e.receiver].includes(c.id),
                    ),
                ).length,
              ],
              [
                "Proposed network length",
                lengths.some((n) => n === null)
                  ? "Unknown"
                  : lengths
                      .reduce<number>((s, n) => s + (n ?? 0), 0)
                      .toFixed(0) + " map units",
              ],
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          {sample && (
            <small>
              Sample placements and routes are illustrative. Quantities remain
              unknown.
            </small>
          )}
        </section>
      </div>
    </>
  );
}
