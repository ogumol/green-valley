import { describe, it, expect } from "vitest";
import { studentReport } from "../src/data/studentReport";

describe("studentReport", () => {
  it("maps statuses to rows and defaults missing to 'Not imported'", () => {
    const csv = studentReport(
      [
        {
          email: "a@example.invalid",
          company_id: "c1",
          role: "company_member",
          display_name: "A",
        },
        {
          email: "b@example.invalid",
          company_id: "c1",
          role: "company_member",
          display_name: "B",
        },
      ],
      ["imported"],
      [],
    );
    expect(csv).toContain("imported");
    expect(csv).toContain("Not imported");
  });

  it("attaches validation errors as status-only rows", () => {
    const csv = studentReport(
      [
        {
          email: "a@example.invalid",
          company_id: "c1",
          role: "company_member",
          display_name: "A",
        },
      ],
      ["imported"],
      ["Row 2: Unauthorized email domain."],
    );
    expect(csv).toContain("Row 2: Unauthorized email domain.");
  });

  it("escapes formulae characters like =, +, -, @", () => {
    const csv = studentReport(
      [
        {
          email: "=1+1",
          company_id: "+x",
          role: "company_member",
          display_name: "-y",
        },
        {
          email: "a@example.invalid",
          company_id: "c1",
          role: "company_member",
          display_name: "A",
        },
      ],
      ["imported", "imported"],
      [],
    );
    expect(csv).toContain("'=1+1");
    expect(csv).toContain("'+x");
    expect(csv).toContain("'-y");
  });

  it("produces correct header order", () => {
    const csv = studentReport([], [], []);
    expect(csv).toMatch(
      /^email,display_name,company_id,role,status(?:\r?\n|$)/,
    );
  });
});
