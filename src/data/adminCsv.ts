import Papa from "papaparse";
import { validateAdmins } from "../../supabase/functions/_shared/adminRows";
export type { AdminRow } from "../../supabase/functions/_shared/adminRows";
export function parseAdmins(text: string) {
  const csv = Papa.parse<string[]>(text.replace(/^\uFEFF/, ""), {
    skipEmptyLines: "greedy",
    delimiter: ",",
  });
  const fields = csv.data.shift()?.map((s) => s.trim()) ?? [];
  if (
    csv.errors.length ||
    fields.length !== 3 ||
    [...fields].sort().join(",") !== "display_name,email,role" ||
    csv.data.some((row) => row.length !== 3)
  )
    return {
      rows: [],
      errors: [
        "Invalid CSV. Expected email, display_name, role and three fields per row.",
      ],
    };
  return validateAdmins(
    csv.data.map((row) =>
      Object.fromEntries(fields.map((f, i) => [f, row[i]])),
    ),
  );
}
