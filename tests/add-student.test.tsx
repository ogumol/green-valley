// @vitest-environment jsdom
import { it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { AddStudent } from "../src/features/AddStudent";
import { validateStudents, parseStudents } from "../src/data/csv";
const { invoke, rpc } = vi.hoisted(() => ({ invoke: vi.fn(), rpc: vi.fn() }));
vi.mock("../src/data/client", () => ({ db: { functions: { invoke } }, rpc }));
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});
const row = {
  display_name: "Example",
  email: "gv-fixture-7ed042@uab.cat",
  company_id: "C2",
  role: "company_admin",
};
function start() {
  const edit = vi.fn();
  render(
    <AddStudent
      companies={[{ id: "C2", name: "ITERUM" }]}
      refresh={vi.fn()}
      edit={edit}
    />,
  );
  expect((screen.getByLabelText("Role") as HTMLSelectElement).value).toBe(
    "company_admin",
  );
  for (const [field, value] of [
    ["Full name", " Example "],
    ["Institutional email", row.email.toUpperCase()],
    ["Company", "C2"],
  ])
    fireEvent.change(screen.getByLabelText(field), { target: { value } });
  fireEvent.click(screen.getByText("Review student"));
  return edit;
}
it("reviews a normalized assignment and saves only after confirmation", async () => {
  rpc.mockResolvedValueOnce([false]);
  invoke.mockResolvedValueOnce({ data: { results: ["saved"] } });
  start();
  const confirm = await screen.findByText("Confirm addition");
  expect(invoke).not.toHaveBeenCalled();
  fireEvent.click(confirm);
  await screen.findByText(/Student added/);
  expect(invoke).toHaveBeenCalledWith("students", {
    body: { rows: [row], individual: true, replace: false },
  });
});
it("requires a separate edit for an existing member", async () => {
  rpc
    .mockResolvedValueOnce([true])
    .mockResolvedValueOnce([
      { ...row, company_id: "A1", role: "company_member", active: true },
    ]);
  const edit = start();
  await screen.findByText(/A1 · company_member/);
  fireEvent.click(screen.getByText("Edit existing membership"));
  expect(edit).toHaveBeenCalledWith(row.email);
  expect(invoke).not.toHaveBeenCalled();
});
it("blocks existing Auth accounts without membership", async () => {
  rpc.mockResolvedValueOnce([true]).mockResolvedValueOnce([]);
  start();
  await screen.findByText(/No membership/);
  expect(screen.queryByText("Confirm addition")).toBeNull();
  expect(invoke).not.toHaveBeenCalled();
});
it.each([
  { display_name: " " },
  { email: "" },
  { company_id: "" },
  { role: "" },
  { email: "a..x@uab.cat" },
  { email: "a@example.invalid" },
  { role: "park_admin" },
])("rejects invalid fields %o", (bad) => {
  expect(
    validateStudents([{ ...row, ...bad }], ["C2"], undefined, true).errors
      .length,
  ).toBeGreaterThan(0);
});
it("shares validation with CSV and detects duplicates", () => {
  const line = row.email + ",C2,company_admin,Example";
  const csv = "email,company_id,role,display_name\n" + line;
  expect(parseStudents(csv, ["C2"])).toEqual(
    validateStudents([row], ["C2"], undefined, true),
  );
  expect(parseStudents(csv + "\n" + line, ["C2"]).errors).toContain(
    "Row 3: Duplicate email.",
  );
});
