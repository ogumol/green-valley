import Papa from "papaparse";

import type { Student } from "./csv";
const COLUMNS = ["email", "display_name", "company_id", "role", "status"];

export function studentReport(
  rows: Student[],
  statuses: string[],
  errors: string[],
): string {
  const dataRows = rows.map((r, i) => ({
    email: r.email,
    display_name: r.display_name,
    company_id: r.company_id,
    role: r.role,
    status: statuses[i] ?? "Not imported",
  }));

  const errorRows = errors.map((e) => ({
    email: "",
    display_name: "",
    company_id: "",
    role: "",
    status: e,
  }));

  return Papa.unparse(
    { fields: COLUMNS, data: [...dataRows, ...errorRows] },
    {
      columns: COLUMNS,
      escapeFormulae: true,
    },
  );
}
