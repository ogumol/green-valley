import { AddStudent } from "./AddStudent";
import { studentReport } from "../data/studentReport";
import { GlobalAdmins } from "./GlobalAdmins";
import { ParkOperations } from "./ParkOperations";
import { useEffect, useState, useCallback } from "react";
import { usePark } from "../data/store";
import { db, rpc } from "../data/client";
import { parseStudents, type Student } from "../data/csv";
import { Heading, Field, SubmitForm, val, Empty } from "./ui";
export function CompanyFields({ company }: { company?: string }) {
  const { state } = usePark();
  const c = state.companies.find((c) => c.id === company);
  return (
    <SubmitForm
      label={c ? "Save profile" : "Create company"}
      action={(f) =>
        rpc("edit_company", {
          company: c?.id ?? val(f, "id"),
          title: val(f, "name"),
          sector: val(f, "activity"),
          details: val(f, "description"),
          logo: val(f, "logo") || null,
        })
      }
    >
      {!c && (
        <Field label="Unique company ID">
          <input name="id" pattern="[A-Z0-9_\-]{1,12}" required />
        </Field>
      )}
      <Field label="Company name">
        <input name="name" defaultValue={c?.name} required maxLength={100} />
      </Field>
      <Field label="Industrial activity">
        <input name="activity" defaultValue={c?.activity} required />
      </Field>
      <Field label="Description">
        <textarea name="description" defaultValue={c?.description} />
      </Field>
      <Field label="Logo URL (HTTPS)">
        <input
          name="logo"
          type="url"
          pattern="https://.*"
          defaultValue={c?.logo_url ?? ""}
        />
      </Field>
    </SubmitForm>
  );
}
export function Admin() {
  const { state, member } = usePark();
  const [directory, setDirectory] = useState<Student[]>([]),
    [query, setQuery] = useState(""),
    [preview, setPreview] = useState<ReturnType<typeof parseStudents> | null>(
      null,
    ),
    [replace, setReplace] = useState(false),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [reports, setReports] = useState<
      {
        id: number;
        post_id: string;
        comment_id: string | null;
        reason: string;
      }[]
    >([]),
    [audit, setAudit] = useState<
      { at: string; action: string; subject: string }[]
    >([]);
  const [report, setReport] = useState("");
  const read = useCallback(async () => {
    try {
      const [d, r, a] = await Promise.all([
        rpc<Student[]>("student_directory"),
        rpc<typeof reports>("content_reports"),
        rpc<typeof audit>("audit_history"),
      ]);
      setDirectory(d);
      setReports(r);
      setAudit(a);
    } catch {
      setMessage("Administrative data could not be loaded.");
    }
  }, []);
  useEffect(() => {
    if (member?.role === "park_admin") void read();
  }, [member?.role, read]);
  if (member?.role !== "park_admin")
    return <Empty>Park administrator access required.</Empty>;
  return (
    <>
      <Heading
        title="Administration"
        sub="Manage park membership, configuration and moderation."
      />
      <section className="panel pad">
        <h2>Student management</h2>
        <AddStudent
          companies={state.companies}
          refresh={read}
          edit={(email) => {
            setQuery(email);
            requestAnimationFrame(() => {
              const details = document.getElementById("member-" + email);
              if (details instanceof HTMLDetailsElement) {
                details.open = true;
                details.scrollIntoView({ block: "center" });
              }
            });
          }}
        />
        <hr />
        <h3>Import students by CSV</h3>
        <p>Up to 300 students per file. Review changes before confirming.</p>
        <Field label="Private student roster">
          <input
            type="file"
            accept=".csv,text/csv"
            disabled={busy}
            onChange={async (e) => {
              setReport("");
              setMessage("");
              setPreview(null);
              setReplace(false);
              const file = e.target.files?.[0];
              if (!file) return;
              if (file.size > 300000) {
                setMessage("Maximum file size is 300 KB.");
                return;
              }
              setBusy(true);
              try {
                const parsed = parseStudents(
                  await file.text(),
                  state.companies.map((c) => c.id),
                );
                setPreview(parsed);
                if (parsed.errors.length)
                  setReport(studentReport(parsed.rows, [], parsed.errors));
              } catch {
                setMessage("Could not read the file.");
              } finally {
                setBusy(false);
              }
            }}
          />
        </Field>
        {preview && (
          <>
            <ul>
              {preview.errors.map((e, i) => (
                <li key={i}>{e}</li>
              ))}
            </ul>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    {["Email", "Company", "Role", "Account"].map((x) => (
                      <th key={x}>{x}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.rows.map((r, i) => (
                    <tr key={i}>
                      <td>{r.email}</td>
                      <td>{r.company_id}</td>
                      <td>{r.role}</td>
                      <td>
                        {directory.some((d) => d.email === r.email)
                          ? "Existing"
                          : "New"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <label>
              <input
                type="checkbox"
                checked={replace}
                onChange={(e) => setReplace(e.target.checked)}
              />{" "}
              Update existing associations and reactivate listed accounts
            </label>
            <p>
              <button
                disabled={busy || !!preview.errors.length}
                className="primary"
                onClick={async () => {
                  if (
                    !confirm(
                      "Provision the previewed students? No invitations will be sent.",
                    )
                  )
                    return;
                  setBusy(true);
                  try {
                    const { data, error } = await db!.functions.invoke(
                      "students",
                      { body: { rows: preview.rows, replace } },
                    );
                    if (error) throw error;
                    const statuses: string[] = data.results;
                    setReport(studentReport(preview.rows, statuses, []));
                    setMessage(
                      ["saved", "unchanged", "failed"]
                        .map(
                          (t) =>
                            statuses.filter((s) => s === t).length + " " + t,
                        )
                        .join(" · "),
                    );
                    setPreview(null);
                    await read();
                  } catch {
                    setReport(
                      studentReport(
                        preview.rows,
                        preview.rows.map(() => "Unknown · verify directory"),
                        [],
                      ),
                    );
                    setMessage(
                      "Import failed. Verify membership changes and retry.",
                    );
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Confirm import
              </button>
            </p>
          </>
        )}
        {message && <p role="status">{message}</p>}
        {report && (
          <button
            onClick={() => {
              const a = document.createElement("a");
              a.href = URL.createObjectURL(
                new Blob([report], { type: "text/csv;charset=utf-8" }),
              );
              a.download = "student-results.csv";
              a.click();
              setTimeout(() => URL.revokeObjectURL(a.href), 1000);
            }}
          >
            Download student results CSV
          </button>
        )}
      </section>
      <GlobalAdmins refresh={read} />
      <section className="panel pad">
        <h2>Membership directory</h2>
        <Field label="Search by email">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </Field>
        {directory
          .filter((s) => s.email.includes(query.toLowerCase()))
          .map((s) => (
            <details key={s.email} id={"member-" + s.email}>
              <summary>
                {s.email} · {s.company_id} {s.role} ·{" "}
                {s.active ? "Active" : "Inactive"}
              </summary>
              {s.role !== "park_admin" && (
                <SubmitForm
                  label="Confirm membership change"
                  onSuccess={() => void read()}
                  action={(f) => {
                    if (!confirm("Change access for this student?"))
                      throw Error("Cancelled");
                    return rpc("manage_student", {
                      address: s.email,
                      company: val(f, "company"),
                      new_role: val(f, "role"),
                      display: s.display_name,
                      enabled: f.has("active"),
                      replace_existing: true,
                    });
                  }}
                >
                  <Field label="Company">
                    <select name="company" defaultValue={s.company_id}>
                      {state.companies.map((c) => (
                        <option key={c.id}>{c.id}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Role">
                    <select name="role" defaultValue={s.role}>
                      <option>company_admin</option>
                      <option>company_member</option>
                    </select>
                  </Field>
                  <label>
                    <input
                      name="active"
                      type="checkbox"
                      defaultChecked={s.active}
                    />{" "}
                    Active account
                  </label>
                </SubmitForm>
              )}
            </details>
          ))}
      </section>
      <details className="panel pad">
        <summary>Companies & map settings</summary>
        <CompanyFields />
        <ParkOperations />
        <p>Official plot areas are fixed. Map distances are schematic.</p>
      </details>
      <details className="panel pad">
        <summary>Marketplace moderation ({reports.length})</summary>
        {reports.map((r) => (
          <SubmitForm
            key={r.id}
            label="Remove reported content"
            onSuccess={() => void read()}
            action={() => {
              if (!confirm("Remove the reported public content?"))
                throw Error("Cancelled");
              return rpc("moderate", {
                post: r.post_id,
                comment_id: r.comment_id,
              });
            }}
          >
            <p>{r.reason}</p>
          </SubmitForm>
        ))}
      </details>
      <details className="panel pad">
        <summary>Audit history</summary>
        {audit.map((a, i) => (
          <p key={i}>
            {a.at} · {a.action} · {a.subject}
          </p>
        ))}
      </details>
    </>
  );
}
