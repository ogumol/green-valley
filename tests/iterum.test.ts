import { describe, it, expect } from "vitest";
import { parseStudents } from "../src/data/csv";
describe("parseStudents", () => {
  it("accepts four fictional example.invalid emails for C2 company_admin", () => {
    const csv = `email,company_id,role,display_name
grupo1@example.invalid,C2,company_admin,Alba
grupo2@example.invalid,C2,company_admin,Ben
grupo3@example.invalid,C2,company_admin,Cla
grupo4@example.invalid,C2,company_admin,Dan`;
    const { rows, errors } = parseStudents(csv, ["C2"], ["example.invalid"]);
    expect(errors).toEqual([]);
    expect(rows).toHaveLength(4);
    rows.forEach((r, i) => {
      expect(r.email).toBe(`grupo${i + 1}@example.invalid`);
      expect(r.company_id).toBe("C2");
      expect(r.role).toBe("company_admin");
    });
  });
});
