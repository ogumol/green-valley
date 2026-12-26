import { describe, it, expect } from "vitest";
import { parseAdmins } from "../src/data/adminCsv";

describe("parseAdmins", () => {
  it("parses valid row with uppercase email and quoted comma name", () => {
    const csv =
      'email,display_name,role\nAlice@EXAMPLE.INVALID,"Test, Alice",park_admin\n';
    const r = parseAdmins(csv);
    expect(r.rows).toEqual([
      {
        email: "alice@example.invalid",
        display_name: "Test, Alice",
        role: "park_admin",
      },
    ]);
    expect(r.errors).toHaveLength(0);
  });

  it("rejects company_admin, company_member, strange role, bad email, wrong header, dupes", () => {
    const csv = [
      "email,display_name,role",
      "user@EXAMPLE.INVALID,pA,rAnGe",
      "bad-email,name,company_admin",
      "x@example.invalid,n,m",
      "dup@example.invalid,a,b",
      "dup@Example.Invalid,c,d",
    ].join("\n");
    const r = parseAdmins(csv);
    expect(r.rows).toHaveLength(0);
    expect(r.errors.length).toBeGreaterThan(0);
  });

  it("rejects wrong header", () => {
    expect(parseAdmins("name,email,role").errors.length).toBeGreaterThan(0);
  });
});
import { adminReport } from "../src/data/adminReport";
it.each(["company_admin", "company_member", "admin", ""])(
  "rejects role %s",
  (role) => {
    expect(
      parseAdmins("email,display_name,role\nx@example.invalid,X," + role)
        .errors,
    ).toContain("Row 2: Only park_admin is allowed.");
  },
);
it("blocks the whole batch for duplicates or malformed emails", () => {
  const result = parseAdmins(
    "email,display_name,role\nx@example.invalid,X,park_admin\nX@example.invalid,Y,park_admin\nbad,Z,park_admin",
  );
  expect(result.rows).toEqual([]);
  expect(result.errors).toEqual([
    "Row 3: Duplicate email.",
    "Row 4: Invalid email.",
  ]);
});
it("exports statuses and escapes spreadsheet formulas", () => {
  const csv = adminReport(
    [{ email: "x@example.invalid", display_name: "=1+1", status: "Created" }],
    ["Row 3: Invalid email."],
  );
  expect(csv).toContain("'=1+1");
  expect(csv).toContain("Row 3: Invalid email.");
});
