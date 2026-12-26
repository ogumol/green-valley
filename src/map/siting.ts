import type { Site } from "./park";
const nuisances: Record<string, string> = {
  C2: "Odour from water treatment could affect nearby homes.",
  B2: "Kiln dust and emissions could affect nearby homes.",
  A4: "Drying dust, odour and truck traffic could affect nearby homes.",
};
export function warnings(company: string, { zone }: Site): string[] {
  const issues: string[] = [];
  if (company === "C2" && zone !== "Low ground")
    issues.push("Wastewater may need uphill pumping instead of gravity flow.");
  if (zone === "Village edge" && nuisances[company])
    issues.push(nuisances[company]);
  if (company === "C3" && zone !== "Substation")
    issues.push("The data centre may need a longer high-voltage connection.");
  return issues;
}
export function validateSiting(company: string, site: Site, reason: string) {
  return warnings(company, site).length && !reason.trim()
    ? "Explain how you will address the siting issues."
    : null;
}
