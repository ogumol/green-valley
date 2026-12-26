import { PGlite } from "@electric-sql/pglite";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
const db = new PGlite();
const admin = "00000000-0000-0000-0000-000000000001",
  a = "00000000-0000-0000-0000-000000000002",
  b = "00000000-0000-0000-0000-000000000003",
  member = "00000000-0000-0000-0000-000000000004";
const q = (sql: string, args: unknown[] = []) => db.query(sql, args);
async function actor(id: string) {
  await db.exec("reset role");
  await q("select set_config('request.jwt.claim.sub',$1,false)", [id]);
  await db.exec("set role authenticated");
}
beforeAll(async () => {
  await db.exec(
    "create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key,email text,raw_app_meta_data jsonb);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;create publication supabase_realtime;",
  );
  for (const f of readdirSync("supabase/migrations").sort())
    await db.exec(readFileSync("supabase/migrations/" + f, "utf8"));
  for (const [i, id] of [admin, a, b, member].entries()) {
    const email = "fictional" + i + "@example.invalid";
    await q(
      "insert into private.pending_enrollment values($1,now()+interval '1 minute')",
      [email],
    );
    await q("insert into auth.users values($1,$2)", [id, email]);
  }
  await q(
    "insert into private.members(user_id,company_id,role) values($1,null,'park_admin'),($2,'A1','company_admin'),($3,'C2','company_admin'),($4,'A1','company_member')",
    [admin, a, b, member],
  );
});
afterAll(() => db.close());
describe.sequential(
  "PostgreSQL authorization and transaction invariants",
  () => {
    it("starts with ten unplaced firms and public parcels, with a private roster", async () => {
      await db.exec("set role anon");
      expect(
        (await q("select id from public.companies where plot_id is null")).rows,
      ).toHaveLength(10);
      expect((await q("select id from public.plots")).rows).toHaveLength(25);
      await expect(q("select * from private.members")).rejects.toThrow();
      await expect(
        q("select * from public.student_directory()"),
      ).rejects.toThrow();
      await expect(
        q("update public.companies set name='Changed'"),
      ).rejects.toThrow();
    });
    it("requires enrollment and rejects cross-company actions and duplicate occupancy", async () => {
      await db.exec("reset role");
      await expect(
        q(
          "insert into auth.users values(gen_random_uuid(),'outsider@example.invalid')",
        ),
      ).rejects.toThrow();
      await actor(a);
      await q("select public.claim_plot('A1',1)");
      await expect(q("select public.claim_plot('C2',2)")).rejects.toThrow();
      await actor(b);
      await expect(q("select public.claim_plot('C2',1)")).rejects.toThrow();
    });
    it("protects management and revokes an existing session", async () => {
      await actor(member);
      await expect(
        q("select public.allow_enrollment('x@example.invalid')"),
      ).rejects.toThrow();
      await expect(
        q("select * from public.student_directory()"),
      ).rejects.toThrow();
      await actor(admin);
      await q(
        "select public.manage_student('fictional3@example.invalid','A1','company_member','',false,true)",
      );
      await actor(member);
      expect((await q("select * from public.my_membership()")).rows).toEqual(
        [],
      );
      await expect(
        q("select public.add_comment('A1',gen_random_uuid(),'Hello')"),
      ).rejects.toThrow();
    });
    it("restricts the catalog, team and event history to authorized operators", async () => {
      await actor(admin);
      await q("select public.save_catalog('L/day','Unit','Daily volume')");
      await actor(a);
      await expect(
        q("select public.save_catalog('z','Unit','test')"),
      ).rejects.toThrow();
      expect((await q("select * from public.company_team('C2')")).rows).toEqual(
        [],
      );
      expect(
        (await q("select * from public.company_history('A1')")).rows.length,
      ).toBeGreaterThan(0);
      await expect(
        q("select public.update_team_role('C2',$1,'company_admin')", [b]),
      ).rejects.toThrow();
    });
    it("requires both parties on identical terms and rejects double commitments", async () => {
      await actor(a);
      const p = String(
        (
          await q("select public.save_post('A1',$1::jsonb) as id", [
            JSON.stringify({
              kind: "Offer",
              title: "Residual heat",
              resource: "heat",
              quantity: 10,
              unit: "MWh/year",
              basis: "measured",
            }),
          ])
        ).rows[0].id,
      );
      const make = async (n: number) =>
        String(
          (
            await q(
              "select public.negotiate($1,'C2',$2,'academic terms') as id",
              [p, n],
            )
          ).rows[0].id,
        );
      const x = await make(7),
        y = await make(5);
      await expect(
        q("select public.approve($1,'C2',1)", [x]),
      ).rejects.toThrow();
      await q("select public.approve($1,'A1',1)", [x]);
      await actor(b);
      await q("select public.approve($1,'C2',1)", [x]);
      expect(
        (await q("select status from public.exchanges where id=$1", [x]))
          .rows[0].status,
      ).toBe("Confirmed");
      await q("select public.approve($1,'C2',1)", [y]);
      await actor(a);
      await expect(q("select public.approve($1,'A1',1)", [y])).rejects.toThrow(
        "Insufficient availability",
      );
      await q("select public.negotiate($1,'C2',6,'revised',$2,1)", [p, x]);
      await expect(
        q("select public.approve($1,'A1',1)", [x]),
      ).rejects.toThrow();
      expect(
        (
          await q(
            "select supplier_ok,receiver_ok from public.exchanges where id=$1",
            [x],
          )
        ).rows[0],
      ).toEqual({ supplier_ok: false, receiver_ok: false });
    });
    it("stages, activates and restores locations without changing agreements", async () => {
      await actor(admin);
      await expect(q("select private.switch_layout(true)")).rejects.toThrow();
      await expect(
        q("select public.assign_site('A1',101,'')"),
      ).rejects.toThrow();
      const agreements = async () =>
        (await q("select * from public.exchanges order by id")).rows;
      await actor(a);
      const routeId = (
        await q(
          "select public.save_route((select id from public.exchanges limit 1),'heat','[[4,4]]',100,'test','{}') as id",
        )
      ).rows[0].id;
      const routeState = async () =>
        (
          await q("select kind,waypoints from public.routes where id=$1", [
            routeId,
          ])
        ).rows[0];
      const before = await agreements();
      expect(before.length).toBeGreaterThan(0);
      await db.exec(
        "reset role; select private.switch_layout(true); set role anon",
      );
      expect((await q("select id from public.plots order by id")).rows).toEqual(
        Array.from({ length: 17 }, (_, i) => ({ id: i + 101 })),
      );
      expect(
        (await q("select id from public.companies where plot_id is not null"))
          .rows,
      ).toEqual([]);
      await expect(q("select * from private.location_log")).rejects.toThrow();
      await actor(a);
      await expect(q("select public.claim_plot('A1',1)")).rejects.toThrow();
      await expect(q("select public.assign_site('A1',1,'')")).rejects.toThrow();
      await expect(
        q("select public.assign_site('C2',110,'')"),
      ).rejects.toThrow();
      await q("select public.assign_site('A1',110,'')");
      expect(await routeState()).toEqual({ kind: "heat", waypoints: [] });
      const changeRoute = (points: string) =>
        q(
          "select public.save_route((select exchange_id from public.route_links where route_id=$1),'high_heat',$2::jsonb,100,'test','{}',$1,(select version from public.routes where id=$1))",
          [routeId, points],
        );
      await expect(changeRoute("[[4,4]]")).rejects.toThrow();
      await changeRoute("[[0,1]]");
      await actor(b);
      await expect(
        q("select public.assign_site('C2',110,'')"),
      ).rejects.toThrow();
      await expect(
        q("select public.assign_site('C2',101,E' \\t')"),
      ).rejects.toThrow();
      await q("select public.assign_site('C2',101,'Filter and pump')");
      await actor(admin);
      for (const company of ["C3", "B2", "A4"])
        await expect(
          q("select public.assign_site($1,102,'')", [company]),
        ).rejects.toThrow();
      await q("select public.assign_site('C2',115,'')");
      await q("select public.assign_site('C3',107,'')");
      await expect(q("select * from private.location_log")).rejects.toThrow();
      expect(await agreements()).toEqual(before);
      await db.exec("reset role");
      expect(
        (
          await q(
            "select reason from private.location_log where company='C2' and plot=101",
          )
        ).rows,
      ).toEqual([{ reason: "Filter and pump" }]);
      await db.exec("select private.switch_layout(false)");
      expect(await routeState()).toEqual({ kind: "heat", waypoints: [[4, 4]] });
      expect(
        (await q("select plot_id from public.companies where id='A1'")).rows,
      ).toEqual([{ plot_id: 1 }]);
      await db.exec("select private.switch_layout(true)");
      expect(await routeState()).toEqual({
        kind: "high_heat",
        waypoints: [[0, 1]],
      });
      expect(
        (await q("select plot_id from public.companies where id='C2'")).rows,
      ).toEqual([{ plot_id: 115 }]);
      expect(await agreements()).toEqual(before);
    });
    it("protects the directory and atomically grants only newly enrolled global accounts", async () => {
      const email = "new@example.invalid",
        id = "00000000-0000-0000-0000-000000000099";
      const check = () =>
        q(
          "select public.admin_import_check(array['FICTIONAL1@example.invalid',$1],true) as flags",
          [email],
        );
      await db.exec("reset role;set role anon");
      await expect(check()).rejects.toThrow();
      await actor(a);
      await expect(check()).rejects.toThrow();
      await actor(admin);
      expect((await check()).rows).toEqual([{ flags: [true, false] }]);
      await q("select public.allow_enrollment($1)", [email]);
      await db.exec("reset role");
      const insert = (actor: string, role: string) =>
        q(
          "insert into auth.users(id,email,raw_app_meta_data) values($1,$2,$3)",
          [
            id,
            email,
            JSON.stringify({
              green_valley_admin_import: {
                actor,
                role,
                email,
                name: "Example",
              },
            }),
          ],
        );
      await expect(insert(a, "park_admin")).rejects.toThrow();
      await expect(insert(admin, "company_admin")).rejects.toThrow();
      // Auth adds app_metadata in a second statement before commit.
      await db.exec("begin");
      await q("insert into auth.users(id,email) values($1,$2)", [id, email]);
      await q("update auth.users set raw_app_meta_data=$1 where id=$2", [
        JSON.stringify({
          green_valley_admin_import: {
            actor: admin,
            role: "park_admin",
            email,
            name: "Example",
          },
        }),
        id,
      ]);
      await db.exec("commit");
      expect(
        (
          await q(
            "select actor from private.audit where action='global admin created' and subject=$1",
            [id],
          )
        ).rows,
      ).toEqual([{ actor: admin }]);
      await actor(id);
      expect((await q("select * from public.my_membership()")).rows).toEqual([
        { company_id: null, role: "park_admin" },
      ]);
      expect((await check()).rows).toEqual([{ flags: [true, true] }]);
      await actor(a);
      expect((await q("select * from public.my_membership()")).rows).toEqual([
        { company_id: "A1", role: "company_admin" },
      ]);
    });
  },
);
