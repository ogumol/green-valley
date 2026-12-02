import { describe, it, expect } from "vitest";
import { parseStudents } from "../src/data/csv";
import { demo } from "../src/data/demo";
import { routePoints } from "../src/map/geometry";
import { annual, inventory } from "../src/data/balances";
describe("student imports", () => {
  const header = "email,company_id,role,display_name\n";
  it("normalizes fictitious addresses and supports quoted names", () => {
    const p = parseStudents(
      header + ' Sample@EXAMPLE.INVALID ,C2,company_member,"Test, One"',
      ["C2"],
      ["example.invalid"],
    );
    expect(p.errors).toEqual([]);
    expect(p.rows[0].email).toBe("sample@example.invalid");
  });
  it("rejects duplicate email, header, role and unknown company", () => {
    expect(
      parseStudents(
        header +
          "a@example.invalid,C2,company_member,A\nA@example.invalid,B2,park_admin,B",
        ["C2"],
        ["example.invalid"],
      ).errors.length,
    ).toBe(3);
    expect(parseStudents("bad,role\nx,y", []).errors.length).toBeGreaterThan(0);
  });
});
it("keeps network segments orthogonal", () => {
  for (const r of demo.routes) {
    const points = routePoints(demo, r);
    expect(points.length).toBeGreaterThan(2);
    points
      .slice(1)
      .forEach(([x, y], i) =>
        expect(x === points[i][0] || y === points[i][1]).toBe(true),
      );
  }
});
it("unknown supply stays unknown and internal transfers are excluded at park boundary", () => {
  expect(inventory(demo)[0].available).toBeNull();
  expect(
    annual(
      {
        ...demo,
        ledger: [
          {
            id: "one",
            company_id: "C2",
            kind: "Delivered input",
            unit: "t/year",
            resource: "Pulp",
            quantity: 2,
            basis: "measured",
            period: "2026",
          },
        ],
      },
      "",
      "2026",
    ),
  ).toEqual([]);
});
