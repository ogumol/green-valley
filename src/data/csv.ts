import Papa from "papaparse";
export type Student = {
  email: string;
  company_id: string;
  role: string;
  display_name: string;
  active?: boolean;
};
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
  const seen = new Set<string>();
  const rows = result.data.map((r, i) => {
    const email = (r.email || "").trim().toLowerCase(),
      company_id = (r.company_id || "").trim(),
      role = (r.role || "").trim(),
      display_name = (r.display_name || "").trim();
    const bad = (msg: string) => errors.push("Row " + (i + 2) + ": " + msg);
    if (
      !/^[^\s@]+@[^\s@]+$/.test(email) ||
      !domains.includes(email.split("@")[1])
    )
      bad("Unauthorized email domain or invalid address.");
    if (seen.has(email)) bad("Duplicate email.");
    seen.add(email);
    if (!companies.includes(company_id)) bad("Unknown company.");
    if (!["company_member", "company_admin"].includes(role))
      bad("Invalid student role.");
    if (display_name.length > 100) bad("Display name is too long.");
    return { email, company_id, role, display_name };
  });
  if (!rows.length || rows.length > 300)
    errors.push("Choose a batch of 1–300 students.");
  return { rows, errors };
}
