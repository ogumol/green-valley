import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { usePark } from "../data/store";
import { rpc } from "../data/client";
import { quantity, type Exchange, type Post } from "../data/model";
import { Empty, Heading, Field, Tag, SubmitForm, val, num } from "./ui";
function Terms({ existing, origin }: { existing?: Exchange; origin?: Post }) {
  const { state, member } = usePark();
  const co = member?.company_id;
  const candidates = state.posts.filter(
    (p) =>
      p.kind === "Offer" &&
      p.status === "Open" &&
      (!origin ||
        p.id === origin.id ||
        (origin.kind === "Request" &&
          p.resource === origin.resource &&
          p.unit === origin.unit)),
  );
  const [offer, setOffer] = useState(
    existing?.offer_id ?? candidates[0]?.id ?? "",
  );
  const p = state.posts.find((p) => p.id === offer);
  if (!p)
    return (
      <Empty>
        Publish a compatible supply offer before proposing an exchange.
      </Empty>
    );
  const receiver =
    existing?.receiver ??
    (origin?.kind === "Request"
      ? origin.company_id
      : co !== p.company_id
        ? co
        : null);
  return (
    <SubmitForm
      label={existing ? "Submit revised terms" : "Create proposal"}
      action={(f) =>
        rpc("negotiate", {
          offer,
          buyer: receiver ?? val(f, "buyer"),
          amount: num(f, "quantity"),
          conditions: val(f, "terms"),
          agreement: existing?.id ?? null,
          expected: existing?.version ?? 0,
          hold: f.has("hold"),
          origin: existing?.origin_id ?? origin?.id ?? offer,
          cancel: f.has("cancel"),
        })
      }
    >
      <Field label="Supply offer">
        <select
          value={offer}
          disabled={!!existing}
          onChange={(e) => setOffer(e.target.value)}
        >
          {candidates.map((p) => (
            <option key={p.id} value={p.id}>
              {p.company_id} · {p.title}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Receiving company">
        <select
          name="buyer"
          defaultValue={receiver ?? ""}
          disabled={!!receiver}
          required
        >
          <option value="">Select a company</option>
          {state.companies
            .filter((c) => c.id !== p.company_id)
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.id} · {c.name}
              </option>
            ))}
        </select>
      </Field>
      <Field label={"Quantity · " + p.unit}>
        <input
          type="number"
          step="any"
          min="0.0000001"
          name="quantity"
          defaultValue={existing?.quantity ?? ""}
          placeholder="Unknown"
        />
      </Field>
      <Field label="Acceptance terms and delivery frequency">
        <textarea
          name="terms"
          maxLength={5000}
          defaultValue={existing?.terms}
        />
      </Field>
      {member?.role !== "company_member" && co === p.company_id && (
        <label>
          <input
            type="checkbox"
            name="hold"
            defaultChecked={existing?.reserved}
          />{" "}
          Reserve supply during negotiation
        </label>
      )}
      {existing && (
        <label>
          <input name="cancel" type="checkbox" /> Cancel this agreement
        </label>
      )}
    </SubmitForm>
  );
}
export function Agreements() {
  const { state, member } = usePark(),
    [params] = useSearchParams();
  const origin = state.posts.find((p) => p.id === params.get("origin"));
  return (
    <>
      <Heading
        title="Exchange agreements"
        sub="Negotiate terms and track bilateral approvals."
      />{" "}
      {member?.company_id && (
        <details key={origin?.id} className="panel pad" open={!!origin}>
          <summary>Propose an exchange</summary>
          <Terms origin={origin} />
        </details>
      )}
      <div className="panel">
        {state.exchanges.map((x) => {
          const party = member?.company_id,
            canEdit = party === x.supplier || party === x.receiver;
          return (
            <details className="record" key={x.id}>
              <summary>
                <span className="route-id">
                  {x.supplier} → {x.receiver}
                </span>
                <b>{x.resource}</b>
                <Tag>{x.status}</Tag>
              </summary>
              <p>
                {quantity(x.quantity, x.unit)} · Terms v{x.version}
                {x.reserved ? " · Reserved" : ""}
              </p>
              <p>{x.terms || "No conditions recorded."}</p>
              <p>
                {x.supplier} {x.supplier_ok ? "approved" : "pending"} ·{" "}
                {x.receiver} {x.receiver_ok ? "approved" : "pending"}
              </p>
              <Link to={"/market?post=" + x.origin_id}>Source publication</Link>
              {canEdit && (
                <>
                  {member?.role !== "company_member" &&
                    x.status !== "Cancelled" && (
                      <SubmitForm
                        label={"Approve version " + x.version}
                        action={() => {
                          if (
                            !confirm(
                              "Approve these terms on behalf of " + party + "?",
                            )
                          )
                            throw Error("Cancelled");
                          return rpc("approve", {
                            agreement: x.id,
                            party,
                            expected: x.version,
                          });
                        }}
                      >
                        {null}
                      </SubmitForm>
                    )}
                  <details>
                    <summary>Revise terms</summary>
                    <Terms existing={x} />
                  </details>
                </>
              )}
            </details>
          );
        })}
        {!state.exchanges.length && <Empty>No exchange proposals yet.</Empty>}
      </div>
    </>
  );
}
