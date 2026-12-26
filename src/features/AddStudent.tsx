import { useState } from "react";
import { rpc, db } from "../data/client";
import { validateStudents, type Student } from "../data/csv";
import { Field, val } from "./ui";

export function AddStudent({
  companies,
  refresh,
  edit,
}: {
  companies: { id: string; name: string }[];
  refresh: () => Promise<void>;
  edit: (email: string) => void;
}) {
  const [review, setReview] = useState<Student | null>(null);
  const [existing, setExisting] = useState<Student | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  function clear() {
    setReview(null);
    setExisting(null);
    setMessage("");
  }
  return (
    <>
      <h3>Add one student</h3>
      <p>
        Review the assignment before saving. Students request their own sign-in
        link.
      </p>
      <form
        className="form"
        onChange={clear}
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          const form = e.currentTarget;
          const f = new FormData(form);
          setBusy(true);
          try {
            if (review) {
              const { data, error } = await db!.functions.invoke("students", {
                body: { rows: [review], individual: true, replace: false },
              });
              if (error || data?.results?.[0] !== "saved") throw Error();
              form.reset();
              setMessage(
                "Student added: " +
                  review.email +
                  " · " +
                  review.company_id +
                  " · " +
                  review.role +
                  ". No email sent.",
              );
              setReview(null);
              await refresh();
              return;
            }
            clear();
            const { rows, errors } = validateStudents(
              [
                {
                  display_name: val(f, "full_name"),
                  email: val(f, "email"),
                  company_id: val(f, "company"),
                  role: val(f, "role"),
                },
              ],
              companies.map((c) => c.id),
              undefined,
              true,
            );
            if (errors.length) {
              setMessage(
                errors.map((x) => x.replace(/^Row 2: /, "")).join(" "),
              );
              return;
            }
            const row = rows[0];
            const flags = await rpc<boolean[]>("admin_import_check", {
              addresses: [row.email],
              committing: false,
            });
            if (flags[0] === false) {
              setReview(row);
              return;
            }
            if (!flags[0]) throw Error();
            const current = (await rpc<Student[]>("student_directory")).find(
              (s) => s.email.toLowerCase() === row.email,
            );
            setMessage(
              "Already registered: " +
                row.email +
                " · " +
                (current
                  ? [
                      current.company_id,
                      current.role,
                      current.active ? "Active" : "Inactive",
                    ]
                      .filter(Boolean)
                      .join(" · ")
                  : "No membership. Use an explicit CSV update.") +
                ". No changes made.",
            );
            if (current && current.role !== "park_admin") {
              setExisting(current);
              await refresh();
            }
          } catch {
            setReview(null);
            setMessage(
              review
                ? "Could not confirm the addition. Review the directory before retrying."
                : "Could not check the account. Try again.",
            );
            if (review) await refresh();
          } finally {
            setBusy(false);
          }
        }}
      >
        <fieldset
          disabled={busy || !!review}
          style={{
            border: 0,
            padding: 0,
            margin: 0,
            minWidth: 0,
            display: "grid",
            gap: "1rem",
            gridTemplateColumns:
              "repeat(auto-fit,minmax(min(100%, 220px),1fr))",
          }}
        >
          <Field label="Full name">
            <input required name="full_name" maxLength={100} />
          </Field>
          <Field label="Institutional email">
            <input
              required
              type="email"
              name="email"
              placeholder="name@uab.cat"
            />
          </Field>
          <Field label="Company">
            <select required name="company" defaultValue="">
              <option value="" disabled>
                Choose a company
              </option>
              {companies.map((c) => (
                <option value={c.id} key={c.id}>
                  {c.id} · {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Role">
            <select required name="role" defaultValue="company_admin">
              <option>company_admin</option>
              <option>company_member</option>
            </select>
          </Field>
        </fieldset>
        {review && (
          <div role="status">
            <strong>New student</strong>
            <p>
              {review.display_name} · {review.email} · {review.company_id} ·{" "}
              {review.role}
            </p>
            <button type="button" disabled={busy} onClick={clear}>
              Back to edit
            </button>
          </div>
        )}
        <button type="submit" className="primary" disabled={busy}>
          {busy
            ? "Please wait…"
            : review
              ? "Confirm addition"
              : "Review student"}
        </button>
        {message && <p role="status">{message}</p>}
        {existing && (
          <button type="button" onClick={() => edit(existing.email)}>
            Edit existing membership
          </button>
        )}
      </form>
    </>
  );
}
