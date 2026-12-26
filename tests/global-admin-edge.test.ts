import { it, expect, vi, afterAll } from "vitest";
const createClient = vi.hoisted(() => vi.fn());
vi.mock("npm:@supabase/supabase-js@2.120.0", () => ({ createClient }));
let handle: (req: Request) => Promise<Response>;
vi.stubGlobal("Deno", {
  env: { get: () => "fixture" },
  serve: (cb: typeof handle) => {
    handle = cb;
  },
});
afterAll(() => vi.unstubAllGlobals());
const row = {
  email: "new@example.invalid",
  display_name: "Example",
  role: "park_admin",
};
it("checks permissions and creates only new accounts with unconfirmed email", async () => {
  await import("../supabase/functions/global-admins/index");
  const createUser = vi
    .fn()
    .mockResolvedValue({ data: { user: { id: "new" } } });
  let role = "company_member";
  const rpc = vi.fn(async (name: string) => ({
    data:
      name === "my_membership"
        ? [{ role }]
        : name === "student_directory"
          ? [{ ...row, active: true, company_id: null }]
          : name === "admin_import_check"
            ? [false, true]
            : null,
  }));
  createClient.mockReturnValue({
    rpc,
    auth: {
      getUser: async () => ({ data: { user: { id: "actor" } } }),
      admin: { createUser },
    },
  });
  const send = (
    mode: string,
    rows = [row, { ...row, email: "old@example.invalid" }],
  ) =>
    handle(
      new Request("https://example.invalid", {
        method: "POST",
        headers: { authorization: "Bearer fictional" },
        body: JSON.stringify({ rows, mode }),
      }),
    );
  expect((await send("commit")).status).toBe(403);
  role = "park_admin";
  expect(
    (await send("commit", [{ ...row, role: "company_admin" }])).status,
  ).toBe(400);
  expect(await (await send("preview")).json()).toEqual({
    results: ["New", "Existing · skipped"],
  });
  expect(createUser).not.toHaveBeenCalled();
  expect(await (await send("commit")).json()).toEqual({
    results: ["Created", "Existing · skipped"],
  });
  expect(createUser).toHaveBeenCalledTimes(1);
  expect(createUser).toHaveBeenCalledWith({
    email: row.email,
    email_confirm: false,
    app_metadata: {
      green_valley_admin_import: {
        actor: "actor",
        email: row.email,
        name: row.display_name,
        role: "park_admin",
      },
    },
  });
});
