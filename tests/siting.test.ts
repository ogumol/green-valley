import { it, expect } from "vitest";
import { warnings, validateSiting } from "../src/map/siting";
import { sites } from "../src/map/park";
it("requires a reason for each exceptional placement, without pricing", () => {
  for (const site of sites) {
    const village = ["L1", "L2", "L4"].includes(site.label) ? 1 : 0;
    const expected = {
      A1: 0,
      A4: village,
      B2: village,
      C2: village + Number(!["L10", "L12", "L15"].includes(site.label)),
      C3: Number(!["L7", "L8", "L9"].includes(site.label)),
    };
    for (const [company, n] of Object.entries(expected)) {
      const issues = warnings(company, site);
      expect(issues).toHaveLength(n);
      expect(issues.join(" ")).not.toMatch(/€|cost/i);
      expect(Boolean(validateSiting(company, site, " \n "))).toBe(n > 0);
      expect(validateSiting(company, site, "Mitigation plan")).toBeNull();
    }
  }
});
it("distinguishes nuisances", () => {
  expect(warnings("C2", sites[0]).join(" ")).toMatch(/pumping.*Odour/);
  expect(warnings("A4", sites[1])[0]).toMatch(/truck/);
  expect(warnings("B2", sites[3])[0]).toMatch(/Kiln/);
});
