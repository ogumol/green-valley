import { postPayload, committed } from "./iterum-fixture.mjs";
import { requestSignIn } from "../src/data/signin.ts";
// Runs exclusively against the ephemeral local CI stack. All recipients are fictional.
import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { createClient } from "@supabase/supabase-js";
const config = JSON.parse(
  execFileSync("supabase", ["status", "-o", "json"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  }),
);
const api = config.API_URL;
assert.equal(new URL(api).hostname, "127.0.0.1");
const mail = "http://127.0.0.1:54324/api/v1";
const sql = (statement) =>
  execFileSync(
    "docker",
    [
      "exec",
      "-i",
      "supabase_db_green-valley",
      "psql",
      "-X",
      "-q",
      "-v",
      "ON_ERROR_STOP=1",
      "-U",
      "postgres",
      "-d",
      "postgres",
    ],
    { input: statement, stdio: ["pipe", "pipe", "pipe"] },
  );
const admin = createClient(api, config.SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});
const browser = () =>
  createClient(api, config.ANON_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
async function provision(email, company) {
  sql(
    "insert into private.pending_enrollment values ('" +
      email +
      "', now()+interval '10 minutes')",
  );
  const { data, error } = await admin.auth.admin.createUser({
    email,
    email_confirm: false,
  });
  assert.equal(error, null);
  assert.ok(!data.user.email_confirmed_at);
  sql(
    "insert into private.members(user_id,company_id,role) values ('" +
      data.user.id +
      "','" +
      company +
      "','company_admin')",
  );
  return data.user.id;
}
async function tokenFor(email) {
  const request = await requestSignIn(
    browser(),
    email,
    "http://127.0.0.1:4173/green-valley/",
  );
  assert.equal(request.error, null);
  for (let i = 0; i < 30; i++) {
    const { messages } = await fetch(mail + "/messages").then((r) => r.json());
    const msg = messages.find((m) => m.To.some((p) => p.Address === email));
    if (msg) {
      const body = await fetch(mail + "/message/" + msg.ID).then((r) =>
        r.json(),
      );
      const match = body.HTML.match(/#verify\?token_hash=([^"<\s]+)/);
      assert.ok(match, "Mail must contain the fragment callback");
      return match[1];
    }
    await delay(400);
  }
  throw Error("No local email arrived");
}
async function signIn(email, company) {
  const id = await provision(email, company),
    token = await tokenFor(email);
  const client = browser();
  const { data, error } = await client.auth.verifyOtp({
    token_hash: token,
    type: "email",
  });
  assert.equal(error, null);
  assert.ok(data.session);
  assert.ok(
    (await browser().auth.verifyOtp({ token_hash: token, type: "email" }))
      .error,
  );
  assert.equal((await client.rpc("my_membership")).data[0].company_id, company);
  return { client, id, session: data.session };
}
const alice = await signIn("fictional-a@example.invalid", "A1"),
  bob = await signIn("fictional-b@example.invalid", "C2");
assert.ok(
  (
    await browser().auth.signInWithOtp({
      email: "outsider@example.invalid",
      options: { shouldCreateUser: false },
    })
  ).error,
);
assert.ok(
  (
    await browser().auth.signUp({
      email: "outsider@example.invalid",
      password: crypto.randomUUID(),
    })
  ).error,
);
const anon = browser();
assert.ok((await anon.rpc("student_directory")).error);
assert.ok(
  (await alice.client.rpc("claim_plot", { company: "C2", plot: 3 })).error,
);
const team = [bob];
for (let i = 2; i <= 4; i++)
  team.push(await signIn("iterum" + i + "@example.invalid", "C2"));
assert.equal(new Set(team.map((t) => t.id)).size, 4);
sql("select private.switch_layout(true)");
const claims = await Promise.all(
  [alice, bob].map(({ client }, i) =>
    client.rpc("assign_site", {
      company: ["A1", "C2"][i],
      plot: 110,
      reason: "",
    }),
  ),
);
assert.equal(claims.filter((c) => !c.error).length, 1);
assert.equal(
  (await anon.from("companies").select("id").eq("plot_id", 110)).data.length,
  1,
);
const persisted = browser();
assert.equal(
  (
    await persisted.auth.setSession({
      access_token: alice.session.access_token,
      refresh_token: alice.session.refresh_token,
    })
  ).error,
  null,
);
assert.equal((await persisted.rpc("my_membership")).data[0].company_id, "A1");
// A second independent subscription must observe a committed write.
let notified;
const changed = new Promise((resolve) => {
  notified = resolve;
});
let subscribed;
const replicationReady = new Promise((resolve) => {
  subscribed = resolve;
});
const sub = anon
  .channel("test-park-revisions")
  .on("system", {}, ({ extension, status }) => {
    if (extension === "postgres_changes" && status === "ok") subscribed();
  })
  .on(
    "postgres_changes",
    { event: "UPDATE", schema: "public", table: "revisions" },
    () => notified(),
  );
await Promise.race([
  new Promise((resolve, reject) =>
    sub.subscribe((state) => {
      if (state === "SUBSCRIBED") resolve();
      else if (state === "CHANNEL_ERROR" || state === "TIMED_OUT")
        reject(Error("Subscription failed"));
    }),
  ),
  delay(15000).then(() => {
    throw Error("Subscription timed out");
  }),
]);
await Promise.race([
  replicationReady,
  delay(45000).then(() => {
    throw Error("Postgres subscription did not become ready");
  }),
]);
const post = await alice.client.rpc("save_post", {
  company: "A1",
  payload: {
    title: "Synthetic heat",
    kind: "Offer",
    resource: "Thermal energy",
    unit: "MWh/year",
    quantity: 20,
    basis: "assumed",
  },
});
assert.equal(post.error, null);
await Promise.race([
  changed,
  delay(15000).then(() => {
    throw Error("Missing Realtime event");
  }),
]);
await anon.removeChannel(sub);
const note = await bob.client.rpc("add_comment", {
  company: "C2",
  post: post.data,
  message: "Interested in this example.",
});
assert.equal(note.error, null);
assert.equal(
  (
    await alice.client
      .from("comments")
      .select("company_id")
      .eq("post_id", post.data)
  ).data[0].company_id,
  "C2",
);
const deal = await bob.client.rpc("negotiate", {
  offer: post.data,
  buyer: "C2",
  amount: 5,
  conditions: "Synthetic quarterly delivery",
});
assert.equal(deal.error, null);
await Promise.all(
  [
    [alice, "A1"],
    [bob, "C2"],
  ].map(async ([who, party]) => {
    assert.equal(
      (
        await who.client.rpc("approve", {
          agreement: deal.data,
          party,
          expected: 1,
        })
      ).error,
      null,
    );
  }),
);
assert.equal(
  (await anon.from("exchanges").select("status").eq("id", deal.data).single())
    .data.status,
  "Confirmed",
);
// All four sessions predate activation. Check shared state and cross-company boundaries.
const ok = async (promise) => {
  const { data, error } = await promise;
  assert.equal(error, null);
  return data;
};
const shared = async (table, columns) => {
  const snapshots = await Promise.all(
    team.map(({ client }) =>
      ok(client.from(table).select(columns).order("id")),
    ),
  );
  for (const rows of snapshots) assert.deepEqual(rows, snapshots[0]);
  return snapshots[0];
};
const events = [];
const channels = [];
for (const { client } of team) {
  const membership = await ok(client.rpc("my_membership"));
  assert.equal(membership[0].company_id, "C2");
  assert.equal(membership[0].role, "company_admin");
  assert.ok(
    (await client.rpc("assign_site", { company: "A1", plot: 107, reason: "" }))
      .error,
  );
  assert.ok(
    (
      await client.rpc("approve", {
        agreement: deal.data,
        party: "A1",
        expected: 1,
      })
    ).error,
  );
  assert.ok(
    (
      await client.rpc("manage_student", {
        address: "fictional-b@example.invalid",
        company: "C2",
        new_role: "park_admin",
        display: "",
        enabled: true,
        replace_existing: true,
      })
    ).error,
  );
  let notify;
  events.push(
    new Promise((resolve) => {
      notify = resolve;
    }),
  );
  const ch = client.channel("iterum-sync");
  channels.push(ch);
  await Promise.race([
    new Promise((resolve) =>
      ch
        .on("system", {}, ({ extension, status }) => {
          if (extension === "postgres_changes" && status === "ok") resolve();
        })
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "revisions" },
          () => notify(),
        )
        .subscribe(),
    ),
    delay(30000).then(() => {
      throw Error("ITERUM subscription timeout");
    }),
  ]);
}
await ok(
  bob.client.rpc("assign_site", { company: "C2", plot: 115, reason: "" }),
);
await Promise.race([
  Promise.all(events),
  delay(15000).then(() => {
    throw Error("ITERUM replication missing");
  }),
]);
await Promise.all(
  team.map(({ client }, i) => client.removeChannel(channels[i])),
);
assert.equal(
  (await shared("companies", "id,plot_id")).find((c) => c.id === "C2").plot_id,
  115,
);
assert.ok(
  (
    await bob.client.rpc("assign_site", {
      company: "C2",
      plot: 101,
      reason: "  ",
    })
  ).error,
);
await ok(
  bob.client.rpc("assign_site", {
    company: "C2",
    plot: 101,
    reason: "Pump and odour control",
  }),
);
const save = (client, kind, i, id) =>
  client.rpc("save_post", {
    company: "C2",
    payload: { ...postPayload, kind, title: "Synthetic " + kind + " " + i },
    ...(id ? { post: id } : {}),
  });
for (const kind of ["Offer", "Request"]) {
  const ids = await Promise.all(
    team.map(({ client }, i) => ok(save(client, kind, i))),
  );
  assert.equal(new Set(ids).size, 4);
  for (const [i, { client }] of team.entries()) {
    await ok(save(client, kind, i + 4, ids[(i + 1) % 4]));
    assert.ok((await save(client, kind, i, post.data)).error);
  }
}
const propose = (client, args = {}) =>
  client.rpc("negotiate", {
    offer: post.data,
    buyer: "C2",
    amount: 1,
    conditions: "Test terms",
    ...args,
  });
for (const [i, { client }] of team.entries()) {
  const agreement = await ok(propose(client));
  const edits = await Promise.all(
    [client, team[(i + 1) % 4].client].map((c) =>
      propose(c, { agreement, expected: 1 }),
    ),
  );
  assert.equal(edits.filter((x) => !x.error).length, 1);
  await ok(client.rpc("approve", { agreement, party: "C2", expected: 2 }));
  await ok(
    alice.client.rpc("approve", { agreement, party: "A1", expected: 2 }),
  );
}
await ok(
  bob.client.rpc("save_route", {
    agreement: deal.data,
    network: "high_heat",
    points: [[0, 1]],
    max_flow: 10,
    notes: "Test",
    details: {},
  }),
);
assert.equal((await shared("routes", "id,kind,waypoints")).length, 1);
assert.equal(
  (await shared("exchanges", "id,status,quantity")).filter(
    (e) => e.status === "Confirmed",
  ).length,
  5,
);
assert.equal(
  committed(
    await shared("exchanges", "id,offer_id,status,quantity"),
    post.data,
  ),
  9,
);
await shared("posts", "id,company_id,quantity,unit");
await shared("ledger", "id,quantity,unit");
sql("select private.switch_layout(false);select private.switch_layout(true)");
assert.equal(
  (await shared("companies", "id,plot_id")).find((c) => c.id === "C2").plot_id,
  101,
);
for (const { client } of team)
  assert.equal((await ok(client.rpc("my_membership")))[0].company_id, "C2");
console.log(
  "ITERUM four independent sessions, Realtime, permissions, concurrent edits and recovery passed",
);
const expEmail = "fictional-expired@example.invalid";
await provision(expEmail, "B2");
const expired = await tokenFor(expEmail);
sql(
  "update auth.users set confirmation_sent_at=now()-interval '2 hours', recovery_sent_at=now()-interval '2 hours' where email='" +
    expEmail +
    "'",
);
assert.ok(
  (await browser().auth.verifyOtp({ token_hash: expired, type: "email" }))
    .error,
);
sql("update private.members set active=false where user_id='" + alice.id + "'");
assert.deepEqual((await alice.client.rpc("my_membership")).data, []);
assert.ok(
  (
    await alice.client.rpc("assign_site", {
      company: "A1",
      plot: 102,
      reason: "",
    })
  ).error,
);
// The local mail catcher prevents external delivery, including during provisioning.
const importRow = {
  email: "green-valley-fixture-7ed042@uab.cat",
  company_id: "C2",
  role: "company_member",
  display_name: "Fictional test member",
};
const invoke = (rows) =>
  bob.client.functions.invoke("students", { body: { rows, replace: false } });
assert.ok((await invoke([importRow])).error);
const single = (student, replace = false) =>
  bob.client.functions.invoke("students", {
    body: { rows: [student], individual: true, replace },
  });
assert.equal((await single(importRow)).error.context.status, 403);
const globalRow = {
  email: "park-admin@example.invalid",
  display_name: "Synthetic administrator",
  role: "park_admin",
};
const globals = (mode, rows = [globalRow]) =>
  bob.client.functions.invoke("global-admins", { body: { mode, rows } });
assert.equal((await globals("commit")).error.context.status, 403);
sql(
  "update private.members set role='park_admin' where user_id='" + bob.id + "'",
);
const beforeCount = (await fetch(mail + "/messages").then((r) => r.json()))
  .total;
const roster = Array.from({ length: 4 }, (_, i) => ({
  ...importRow,
  email: importRow.email.replace("@", "-" + i + "@"),
  role: "company_admin",
}));
const individualAdmin = {
  ...roster[0],
  email: importRow.email.replace("@", "-admin@"),
  company_id: "A1",
};
for (const invalid of [
  { role: "park_admin" },
  { email: "invalid" },
  { email: "user@example.invalid" },
  { display_name: " " },
  { company_id: "" },
]) {
  assert.equal(
    (await single({ ...importRow, ...invalid })).error.context.status,
    400,
  );
}
assert.deepEqual(
  (
    await single({
      ...importRow,
      email: " " + importRow.email.toUpperCase() + " ",
    })
  ).data.results,
  ["saved"],
);
const concurrent = await Promise.all([
  single(individualAdmin),
  single(individualAdmin),
]);
assert.equal(
  concurrent.filter((x) => x.data?.results?.[0] === "saved").length,
  1,
);
assert.equal(
  (await single({ ...importRow, company_id: "A1" })).error.context.status,
  409,
);
assert.equal(
  (await single({ ...importRow, role: "company_admin" }, true)).error.context
    .status,
  400,
);
assert.deepEqual((await invoke([importRow, individualAdmin])).data.results, [
  "unchanged",
  "unchanged",
]);
const { data: studentList } = await bob.client.rpc("student_directory");
for (const student of [importRow, individualAdmin]) {
  const matches = studentList.filter((x) => x.email === student.email);
  assert.deepEqual(matches, [{ ...student, active: true }]);
  sql(
    `do $$ begin if (select count(*) from private.audit a join auth.users u on a.subject=u.id::text where a.action='membership updated' and a.actor='${bob.id}' and u.email='${student.email}')<>1 then raise exception 'Unexpected membership audit count'; end if; end $$;`,
  );
}
const initial = await invoke(roster);
if (initial.error)
  throw Error(
    `Local roster import failed (HTTP ${initial.error.context?.status}): ${await initial.error.context?.text()}`,
  );
assert.deepEqual(initial.data.results, Array(4).fill("saved"));
const existing = { ...globalRow, email: roster[0].email };
assert.deepEqual(
  (await globals("preview", [existing, globalRow])).data.results,
  ["Existing · skipped", "New"],
);
assert.ok(
  (await globals("commit", [{ ...globalRow, role: "company_admin" }])).error,
);
assert.deepEqual(
  (await globals("commit", [existing, globalRow])).data.results,
  ["Existing · skipped", "Created"],
);
assert.deepEqual((await globals("commit")).data.results, [
  "Existing · skipped",
]);
const repeated = await invoke(roster);
assert.equal(repeated.error, null);
assert.deepEqual(repeated.data.results, Array(4).fill("unchanged"));
assert.ok((await invoke([importRow, { ...importRow }])).error);
assert.ok((await invoke([{ ...importRow, company_id: "ZZ" }])).error);
assert.ok((await invoke([{ ...importRow, role: "park_admin" }])).error);
assert.equal(
  (await fetch(mail + "/messages").then((r) => r.json())).total,
  beforeCount,
);
const studentSession = browser();
assert.equal(
  (
    await studentSession.auth.verifyOtp({
      token_hash: await tokenFor(importRow.email),
      type: "email",
    })
  ).error,
  null,
);
assert.deepEqual((await studentSession.rpc("my_membership")).data, [
  { company_id: "C2", role: "company_member" },
]);
assert.equal(
  (
    await studentSession.functions.invoke("global-admins", {
      body: { mode: "preview", rows: [globalRow] },
    })
  ).error.context.status,
  403,
);
await studentSession.auth.signOut();
const imported = browser();
assert.equal(
  (
    await imported.auth.verifyOtp({
      token_hash: await tokenFor(globalRow.email),
      type: "email",
    })
  ).error,
  null,
);
assert.deepEqual((await imported.rpc("my_membership")).data, [
  { company_id: null, role: "park_admin" },
]);
await imported.auth.signOut();
await bob.client.auth.signOut();
assert.equal((await bob.client.auth.getSession()).data.session, null);
console.log(
  "Passed local email delivery, cross-device redemption, replay, expiry, restored sessions, logout, enrollment, privacy, competing plot claims, bilateral approvals and immediate revocation.",
);
