import { useEffect, useState } from "react";
import { usePark } from "../data/store";
import { rpc } from "../data/client";
import { SubmitForm, Field, val } from "./ui";
import { Assignment, claim } from "../map/Assignment";
export function ParkOperations() {
  const { state } = usePark();
  const [company, setCompany] = useState(""),
    [plot, setPlot] = useState<number | null>(null);
  return (
    <>
      <h3>Parcel assignment</h3>
      <SubmitForm
        label="Confirm assignment"
        action={(f) => claim(company, plot, f)}
        onSuccess={() => {
          setCompany("");
          setPlot(null);
        }}
      >
        <Field label="Company">
          <select
            name="company"
            required
            value={company}
            onChange={(e) => setCompany(e.target.value)}
          >
            <option value="">Select a company</option>
            {state.companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Parcel">
          <select
            name="plot"
            value={plot ?? ""}
            onChange={(e) => setPlot(Number(e.target.value) || null)}
          >
            <option value="">Release current parcel</option>
            {state.plots
              .filter((p) => !state.companies.some((c) => c.plot_id === p.id))
              .map((p) => (
                <option key={p.id} value={p.id}>
                  Plot L{p.id - 100}
                </option>
              ))}
          </select>
        </Field>
        <Assignment company={company} plot={plot} />
      </SubmitForm>
      <h3>Resource categories & units</h3>
      <ul>
        {state.catalog.map((c) => (
          <li key={c.id}>
            {c.id} · {c.description}
          </li>
        ))}
      </ul>
      <SubmitForm
        label="Save catalog entry"
        action={(f) =>
          rpc("save_catalog", {
            entry: val(f, "entry"),
            entry_kind: val(f, "kind"),
            description: val(f, "description"),
          })
        }
      >
        <Field label="Kind">
          <select name="kind">
            <option>Unit</option>
            <option>Category</option>
          </select>
        </Field>
        <Field label="Label or unit symbol">
          <input name="entry" required maxLength={80} />
        </Field>
        <Field label="Meaning and measurement boundary">
          <input name="description" required maxLength={160} />
        </Field>
      </SubmitForm>
    </>
  );
}
type TeamMember = {
  member_id: string;
  display_name: string;
  role: string;
  active: boolean;
};
export function Team({ company }: { company: string }) {
  const [people, setPeople] = useState<TeamMember[]>([]),
    [history, setHistory] = useState<
      { at: string; action: string; subject: string }[]
    >([]),
    [rev, setRev] = useState(0),
    [err, setErr] = useState("");
  useEffect(() => {
    let mounted = true;
    Promise.all([
      rpc<TeamMember[]>("company_team", { company }),
      rpc<typeof history>("company_history", { company }),
    ])
      .then(([a, b]) => {
        if (mounted) {
          setPeople(a);
          setHistory(b);
          setErr("");
        }
      })
      .catch(() => {
        if (mounted) setErr("Company administration could not be loaded.");
      });
    return () => {
      mounted = false;
    };
  }, [company, rev]);
  return (
    <details className="panel pad">
      <summary>Team & company history</summary>
      {err && <p role="alert">{err}</p>}
      {people.map((p) => (
        <details key={p.member_id}>
          <summary>
            {p.display_name || p.member_id.slice(0, 8)} · {p.role} ·{" "}
            {p.active ? "Active" : "Inactive"}
          </summary>
          {p.active && (
            <SubmitForm
              label="Change company role"
              onSuccess={() => setRev((v) => v + 1)}
              action={(f) => {
                if (
                  !confirm("Change this member’s authority within the company?")
                )
                  throw Error("Cancelled");
                return rpc("update_team_role", {
                  company,
                  student: p.member_id,
                  assigned_role: val(f, "role"),
                });
              }}
            >
              <Field label="Role">
                <select name="role" defaultValue={p.role}>
                  <option>company_admin</option>
                  <option>company_member</option>
                </select>
              </Field>
            </SubmitForm>
          )}
        </details>
      ))}
      <h3>Company activity</h3>
      {history.length ? (
        history.map((e, i) => (
          <p key={i}>
            {new Date(e.at).toLocaleString("en-GB")} · {e.action} · {e.subject}
          </p>
        ))
      ) : (
        <p>No changes recorded yet.</p>
      )}
    </details>
  );
}
