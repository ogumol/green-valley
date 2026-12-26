export type Student = {
  email: string;
  company_id: string;
  role: string;
  display_name: string;
  active?: boolean;
};
export function validateStudents(
  input: Partial<Student>[],
  companies: string[],
  domains = ["uab.cat"],
  individual = false,
) {
  const errors: string[] = [];
  const clean = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const seen = new Set<string>();
  const rows = input.map((r, i) => {
    const email = clean(r.email).toLowerCase(),
      company_id = clean(r.company_id),
      role = clean(r.role),
      display_name = clean(r.display_name);
    const bad = (msg: string) => errors.push("Row " + (i + 2) + ": " + msg);
    if (
      email.length > 254 ||
      !/^(?!\.)(?!.*\.\.)[a-z0-9_%+.-]{1,64}(?<!\.)@[a-z0-9.-]+$/.test(email) ||
      !domains.includes(email.split("@")[1])
    )
      bad("Unauthorized email domain or invalid address.");
    if (seen.has(email)) bad("Duplicate email.");
    seen.add(email);
    if (!companies.includes(company_id)) bad("Unknown company.");
    if (!["company_member", "company_admin"].includes(role))
      bad("Invalid student role.");
    if (individual && !display_name) bad("Full name is required.");
    if (display_name.length > 100) bad("Display name is too long.");
    return { email, company_id, role, display_name };
  });
  if (!rows.length || rows.length > 300)
    errors.push("Choose a batch of 1–300 students.");
  return { rows, errors };
}
