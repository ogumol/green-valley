import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { usePark } from "../data/store";
import { rpc } from "../data/client";
import { networks, quantity, type Route } from "../data/model";
import { routeLength } from "../map/geometry";
import { Heading, Field, SubmitForm, Tag, Empty, val, num } from "./ui";
function Editor({ route }: { route?: Route }) {
  const { state, member } = usePark(),
    co = member?.company_id;
  const agreements = state.exchanges.filter(
    (e) =>
      (e.supplier === co || e.receiver === co) &&
      e.status !== "Cancelled" &&
      (!route ||
        (e.supplier === route.supplier &&
          e.receiver === route.receiver &&
          e.unit === route.unit)),
  );
  if (!agreements.length)
    return <Empty>An exchange between two companies is needed.</Empty>;
  return (
    <SubmitForm
      label="Save infrastructure proposal"
      action={(f) => {
        const points = val(f, "points")
          ? val(f, "points")
              .split(";")
              .map((p) => p.split(",").map(Number))
          : [];
        if (
          points.some(
            (p) =>
              p.length !== 2 ||
              p[0] < 0 ||
              p[0] > 1 ||
              p[1] < 0 ||
              p[1] > 2 ||
              p.some((x) => !Number.isInteger(x)),
          )
        )
          throw Error("Use integer corridor nodes, for example 0,1;1,1.");
        return rpc("save_route", {
          agreement: val(f, "agreement"),
          network: val(f, "kind"),
          points,
          max_flow: num(f, "capacity"),
          notes: val(f, "notes"),
          details: Object.fromEntries(
            ["flow", "cost", "legal", "return", "compatibility"].map((k) => [
              k,
              val(f, k),
            ]),
          ),
          route: route?.id ?? null,
          expected: route?.version ?? 0,
        });
      }}
    >
      <Field label="Supported exchange">
        <select
          name="agreement"
          defaultValue={
            state.route_links.find((k) => k.route_id === route?.id)?.exchange_id
          }
        >
          {agreements.map((e) => (
            <option key={e.id} value={e.id}>
              {e.supplier} → {e.receiver} · {e.resource} ({e.unit})
            </option>
          ))}
        </select>
      </Field>
      <Field label="Infrastructure type">
        <select name="kind" defaultValue={route?.kind}>
          {Object.entries(networks).map(([k, [label]]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Capacity in exchange units">
        <input
          name="capacity"
          type="number"
          min=".000001"
          step="any"
          defaultValue={route?.capacity ?? ""}
        />
      </Field>
      <Field label="Via junctions (west 0 or east 1, north 0 / middle 1 / south 2)">
        <input
          name="points"
          placeholder="0,1;1,1"
          defaultValue={route?.waypoints.map((p) => p.join(",")).join(";")}
        />
      </Field>
      {[
        ["flow", "Flow rate and unit"],
        ["cost", "Estimated cost and currency"],
        ["legal", "Legal requirements"],
        ["compatibility", "Compatibility justification"],
      ].map(([k, n]) => (
        <Field label={n} key={k}>
          <input name={k} defaultValue={route?.technical[k]} />
        </Field>
      ))}
      <Field label="Thermal return line">
        <select name="return" defaultValue={route?.technical.return}>
          <option>No</option>
          <option>Yes</option>
        </select>
      </Field>
      <Field label="Technical notes">
        <textarea name="notes" defaultValue={route?.notes} />
      </Field>
    </SubmitForm>
  );
}
export function Infrastructure() {
  const { state, member } = usePark(),
    [params] = useSearchParams(),
    [kind, setKind] = useState("");
  return (
    <>
      <Heading
        title="Infrastructure"
        sub="Conceptual routes, carrying capacity and technical requirements."
      />
      <div className="filters">
        <select
          aria-label="Network type"
          value={kind}
          onChange={(e) => setKind(e.target.value)}
        >
          <option value="">All networks</option>
          {Object.entries(networks).map(([k, [n]]) => (
            <option key={k} value={k}>
              {n}
            </option>
          ))}
        </select>
      </div>
      {member?.company_id && (
        <details className="panel pad">
          <summary>Design a route</summary>
          <Editor />
        </details>
      )}
      <div className="panel">
        {state.routes
          .filter((r) => !kind || r.kind === kind)
          .map((r) => {
            const can =
              !!member?.company_id &&
              [r.supplier, r.receiver].includes(member.company_id);
            return (
              <details
                className="record"
                key={r.id}
                open={params.get("route") === r.id || undefined}
              >
                <summary>
                  <i
                    className="swatch"
                    style={{ background: networks[r.kind][1] }}
                  />
                  <b>{networks[r.kind][0]}</b>
                  <span>
                    {r.supplier} → {r.receiver}
                  </span>
                  <Tag>{r.status}</Tag>
                </summary>
                <p>
                  Capacity · {quantity(r.capacity, r.unit)} · Length ·{" "}
                  {routeLength(state, r)?.toFixed(1) ?? "Unknown"} map units
                </p>
                {state.exchanges
                  .filter((e) =>
                    state.route_links.some(
                      (l) => l.route_id === r.id && l.exchange_id === e.id,
                    ),
                  )
                  .map((e) => (
                    <p key={e.id}>
                      {e.resource} · {quantity(e.quantity, e.unit)}
                    </p>
                  ))}
                <p>{r.notes}</p>
                {Object.entries(r.technical)
                  .filter(([, v]) => v)
                  .map(([k, v]) => (
                    <p key={k}>
                      {k} · {v}
                    </p>
                  ))}
                {can && (
                  <>
                    <Editor route={r} />
                    {member?.role !== "company_member" &&
                      r.status !== "Cancelled" && (
                        <SubmitForm
                          label="Cancel route"
                          action={() => {
                            if (!confirm("Cancel this infrastructure route?"))
                              throw Error("Cancelled");
                            return rpc("cancel_route", {
                              route: r.id,
                              expected: r.version,
                            });
                          }}
                        >
                          {null}
                        </SubmitForm>
                      )}
                    {member?.role !== "company_member" && (
                      <SubmitForm
                        label="Approve route"
                        action={() =>
                          rpc("approve_route", {
                            route: r.id,
                            party: member.company_id,
                            expected: r.version,
                          })
                        }
                      >
                        {null}
                      </SubmitForm>
                    )}
                  </>
                )}
              </details>
            );
          })}
        {!state.routes.length && (
          <Empty>No physical routes have been proposed.</Empty>
        )}
      </div>
    </>
  );
}
