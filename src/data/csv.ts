import Papa from "papaparse";
import { validateStudents } from "../../supabase/functions/_shared/studentRows";
export {
  validateStudents,
  type Student,
} from "../../supabase/functions/_shared/studentRows";
export function parseStudents(
  text: string,
  companies: string[],
  domains = ["uab.cat"],
) {
  const result = Papa.parse<Record<string, string>>(
    text.replace(/^\uFEFF/, ""),
    {
      header: true,
      skipEmptyLines: "greedy",
      transformHeader: (h) => h.trim().toLowerCase(),
    },
  );
  const required = ["email", "company_id", "role"];
  const fields = result.meta.fields ?? [];
  const errors = result.errors.map((e) => "CSV: " + e.message);
  if (
    required.some((h) => !fields.includes(h)) ||
    fields.some((h) => ![...required, "display_name"].includes(h))
  )
    errors.push("Expected email, company_id, role and optional display_name.");
  const checked = validateStudents(result.data, companies, domains);
  return { rows: checked.rows, errors: [...errors, ...checked.errors] };
}
