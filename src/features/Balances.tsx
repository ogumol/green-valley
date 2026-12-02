import { useState } from "react";
import { usePark } from "../data/store";
import { rpc } from "../data/client";
import { annual, inventory, flowKinds } from "../data/balances";
import { bases, quantity } from "../data/model";
import { Heading, Field, SubmitForm, Empty, num, val } from "./ui";
export function Balances() {
  const { state, member } = usePark(),
    [co, setCo] = useState(""),
    [year, setYear] = useState(String(new Date().getFullYear()));
  const streams = inventory(state, co),
    groups = annual(state, co, year);
  return (
    <>
      <Heading
        title="Material & energy balances"
        sub="Compare quantities within a single resource, unit and reporting boundary."
      />
      <div className="filters">
        <select
          aria-label="System boundary"
          value={co}
          onChange={(e) => setCo(e.target.value)}
        >
          <option value="">Entire park</option>
          {state.companies.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <input
          aria-label="Reporting year"
          type="number"
          value={year}
          onChange={(e) => setYear(e.target.value)}
        />
      </div>
      <section className="panel pad">
        <h2>Supply commitments</h2>
        <p className="muted">
          Available = net offered quantity − reservations − confirmed
          commitments. Each confirmed exchange is counted once.
        </p>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {[
                  "Stream",
                  "Net supply",
                  "Reserved",
                  "Committed",
                  "Available",
                ].map((s) => (
                  <th key={s}>{s}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {streams.map(({ p, committed, reserved, available }) => (
                <tr key={p.id}>
                  <td>
                    {p.company_id} · {p.resource}
                  </td>
                  <td>{quantity(p.quantity, p.unit)}</td>
                  <td>{quantity(reserved, p.unit)}</td>
                  <td>{quantity(committed, p.unit)}</td>
                  <td>{quantity(available, p.unit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!streams.length && <Empty>No supply streams recorded.</Empty>}
      </section>
      <section className="panel pad">
        <h2>Annual flow ledger</h2>
        <p className="muted">
          Park totals exclude deliveries between companies. Record internal
          consumption before declaring net supply. Each resource and unit has
          its own ledger.
        </p>
        {!groups.length && (
          <Empty>No annual observations for this boundary and year.</Empty>
        )}
        {groups.map((g) => {
          const kinds = flowKinds.filter(
            (k) => !!co || !k.startsWith("Delivered"),
          );
          const complete = kinds.every((k) => k in g.amounts);
          const residual = complete
            ? kinds.reduce(
                (s, k) =>
                  s +
                  ([
                    "External input",
                    "Delivered input",
                    "Internal generation",
                  ].includes(k)
                    ? 1
                    : -1) *
                    g.amounts[k],
                0,
              )
            : null;
          return (
            <article key={g.resource + g.unit}>
              <h3>
                {g.resource} · {g.unit}
              </h3>
              {kinds.map((k) => (
                <p key={k}>
                  {k} ·{" "}
                  {k in g.amounts ? quantity(g.amounts[k], g.unit) : "Unknown"}
                </p>
              ))}
              <b>
                {g.unit === "t/year" ? "Unaccounted mass" : "Unaccounted flow"}{" "}
                · {quantity(residual, g.unit)}
              </b>
            </article>
          );
        })}
        {member?.company_id && (
          <details>
            <summary>Record annual observation</summary>
            <SubmitForm
              label="Record flow"
              action={(f) =>
                rpc("record_flow", {
                  company: member.company_id,
                  resource: val(f, "resource"),
                  unit: val(f, "unit"),
                  kind: val(f, "kind"),
                  amount: num(f, "amount"),
                  basis: val(f, "basis"),
                  period: year,
                })
              }
            >
              <Field label="Resource">
                <input name="resource" required />
              </Field>
              {[
                ["kind", flowKinds],
                ["unit", ["t/year", "m³/year", "MWh/year"]],
                ["basis", bases.filter((b) => b !== "unknown")],
              ].map(([k, opts]) => (
                <Field key={String(k)} label={String(k)}>
                  <select name={String(k)}>
                    {(opts as string[]).map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                </Field>
              ))}
              <Field label="Quantity">
                <input
                  name="amount"
                  type="number"
                  step="any"
                  min="0"
                  required
                />
              </Field>
            </SubmitForm>
          </details>
        )}
      </section>
    </>
  );
}
