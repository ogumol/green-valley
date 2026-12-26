import { useState } from "react";
import { parseAdmins, type AdminRow } from "../data/adminCsv";
import { adminReport } from "../data/adminReport";
import { db } from "../data/client";
import { Field } from "./ui";

type Result = AdminRow & { status: string };
async function request(
  rows: AdminRow[],
  mode: "preview" | "commit",
): Promise<string[]> {
  const { data, error } = await db!.functions.invoke("global-admins", {
    body: { mode, rows },
  });
  if (
    error ||
    !Array.isArray(data?.results) ||
    data.results.length !== rows.length ||
    data.results.some((x: unknown) => typeof x !== "string")
  )
    throw Error();
  return data.results;
}
export function GlobalAdmins({ refresh }: { refresh: () => Promise<void> }) {
  const [rows, setRows] = useState<Result[]>([]),
    [errors, setErrors] = useState<string[]>([]),
    [busy, setBusy] = useState(false);
  const fresh = rows.filter((r) => r.status === "New");
  async function preview(file: File) {
    setRows([]);
    setErrors([]);
    setBusy(true);
    try {
      if (file.size > 102400) return setErrors(["Choose a file up to 100 KB."]);
      const parsed = parseAdmins(await file.text());
      if (parsed.errors.length) return setErrors(parsed.errors);
      const statuses = await request(parsed.rows, "preview");
      setRows(parsed.rows.map((row, i) => ({ ...row, status: statuses[i] })));
    } catch {
      setErrors(["Preview unavailable. Check your access and try again."]);
    } finally {
      setBusy(false);
    }
  }
  async function commit() {
    if (
      !fresh.length ||
      !window.confirm(
        "Grant full park administrator access to " +
          fresh.length +
          " new account(s)?",
      )
    )
      return;
    setBusy(true);
    try {
      const statuses = await request(
        fresh.map(({ email, display_name, role }) => ({
          email,
          display_name,
          role,
        })),
        "commit",
      );
      let i = 0;
      setRows(
        rows.map((row) =>
          row.status === "New" ? { ...row, status: statuses[i++] } : row,
        ),
      );
    } catch {
      setRows(
        rows.map((row) =>
          row.status === "New"
            ? { ...row, status: "Unknown · verify directory" }
            : row,
        ),
      );
      setErrors(["Import interrupted. Preview again before retrying."]);
    } finally {
      setBusy(false);
      void refresh();
    }
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob(
        [
          adminReport(
            rows.map(({ email, display_name, status }) => ({
              email,
              display_name,
              status,
            })),
            errors,
          ),
        ],
        { type: "text/csv;charset=utf-8" },
      ),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "global-admin-results.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <section className="panel pad">
      <h2>Global administrators</h2>
      <p>
        CSV columns: email, display_name, role. Only park_admin is accepted (up
        to 50). Existing accounts are skipped. No emails are sent.
      </p>
      <Field label="Preview global administrator CSV">
        <input
          disabled={busy}
          type="file"
          accept=".csv,text/csv"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void preview(file);
          }}
        />
      </Field>
      {busy && <p role="status">Checking accounts…</p>}
      {errors.length > 0 && (
        <div role="alert">
          {errors.map((e, i) => (
            <p key={i}>{e}</p>
          ))}
        </div>
      )}
      {rows.length > 0 && (
        <ul>
          {rows.map((r) => (
            <li key={r.email}>
              {r.display_name} ({r.email}) — <strong>{r.status}</strong>
            </li>
          ))}
        </ul>
      )}
      {!!fresh.length && (
        <button disabled={busy} onClick={commit}>
          Import {fresh.length} global administrator(s)
        </button>
      )}
      {!!(rows.length || errors.length) && (
        <button disabled={busy} onClick={download}>
          Download results CSV
        </button>
      )}
    </section>
  );
}
