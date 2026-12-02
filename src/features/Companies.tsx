import { Team } from "./ParkOperations";
import { Link, useParams } from "react-router-dom";
import { Factory, MapPin } from "lucide-react";
import { usePark } from "../data/store";
import { Heading, Empty, Tag } from "./ui";
import { CompanyFields } from "./Admin";
import { Scene, initialLayers } from "../map/Scene";
import { bounds } from "../map/geometry";
export function Companies({ mine = false }: { mine?: boolean }) {
  const { state, member } = usePark();
  const params = useParams(),
    id = mine ? member?.company_id : params.id;
  const c = state.companies.find((c) => c.id === id);
  if (mine && !id)
    return (
      <Empty>
        {member?.role === "park_admin" ? (
          <Link to="/admin">Open park administration</Link>
        ) : (
          <Link to="/signin">Sign in to open your company workspace</Link>
        )}
      </Empty>
    );
  if (id && !c) return <Empty>Company unavailable.</Empty>;
  if (!c)
    return (
      <>
        <Heading
          title="Companies"
          sub="Explore the industrial activities and resource profiles of park members."
        />
        <div className="cards">
          {state.companies.map((c) => (
            <Link className="card" to={"/companies/" + c.id} key={c.id}>
              <div className="spread">
                <b className="code">{c.id}</b>
                <Factory size={21} />
              </div>
              <h2>{c.name}</h2>
              <p>{c.activity}</p>
              <small>
                <MapPin size={13} />
                {c.plot_id ? "Plot " + c.plot_id : "Location unassigned"}
              </small>
            </Link>
          ))}
        </div>
      </>
    );
  const posts = state.posts.filter((p) => p.company_id === c.id),
    xs = state.exchanges.filter(
      (e) => e.receiver === c.id || e.supplier === c.id,
    ),
    plot = state.plots.find((p) => p.id === c.plot_id);
  return (
    <>
      <Link to="/companies">Company directory</Link>
      <Heading title={c.name} sub={c.id + " · " + c.activity}>
        <Link className="btn" to={"/export?company=" + c.id}>
          Export company map
        </Link>
      </Heading>
      <div className="two">
        <section className="panel pad">
          {c.logo_url && (
            <img
              className="logo"
              src={c.logo_url}
              referrerPolicy="no-referrer"
              alt={c.name + " logo"}
            />
          )}
          <h2>Company profile</h2>
          <p>{c.description || c.activity}</p>
          <p>
            {plot
              ? "Plot (" + plot.row_no + ", " + plot.col_no + ")"
              : "Location unassigned"}
          </p>
          <h3>Resources</h3>
          {posts.map((p) => (
            <p key={p.id}>
              <Tag>{p.kind}</Tag>{" "}
              <Link to={"/market?post=" + p.id}>{p.title}</Link>
            </p>
          ))}
          {!posts.length && <Empty>No published resources yet.</Empty>}
          <h3>Exchanges</h3>
          {xs.map((e) => (
            <p key={e.id}>
              {e.supplier} → {e.receiver} · {e.resource} <Tag>{e.status}</Tag>
            </p>
          ))}
          {!xs.length && <Empty>No proposals yet.</Empty>}
        </section>
        <section className="panel pad">
          <h2>Company connections</h2>
          <svg width="100%" viewBox={"0 0 " + bounds(state.plots).join(" ")}>
            <Scene
              state={state}
              layers={initialLayers}
              filter={{ company: c.id, direction: "Both", context: false }}
            />
          </svg>
          <p>
            {xs.filter((e) => e.status === "Confirmed").length} confirmed ·{" "}
            {
              xs.filter((e) =>
                ["Proposed", "Under negotiation"].includes(e.status),
              ).length
            }{" "}
            proposed or negotiating
          </p>
        </section>
      </div>
      {member &&
        (member.role === "park_admin" ||
          (member.company_id === c.id && member.role === "company_admin")) && (
          <details className="panel pad">
            <summary>Manage company profile</summary>
            <CompanyFields company={c.id} />
            <Link to="/map">Select a parcel</Link>
          </details>
        )}
      {member &&
        (member.role === "park_admin" ||
          (member.company_id === c.id && member.role === "company_admin")) && (
          <Team company={c.id} />
        )}
    </>
  );
}
