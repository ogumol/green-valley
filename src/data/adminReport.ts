import Papa from "papaparse";

export function adminReport(
  rows: { email: string; display_name: string; status: string }[],
  errors: string[],
): string {
  const errorRows = errors.map((e) => ({
    email: "",
    display_name: "",
    status: e,
  }));
  return Papa.unparse([...rows, ...errorRows], { escapeFormulae: true });
}
