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
const claims = await Promise.all(
  [alice, bob].map(({ client }, i) =>
    client.rpc("claim_plot", { company: ["A1", "C2"][i], plot: 1 }),
  ),
);
assert.equal(claims.filter((c) => !c.error).length, 1);
assert.equal(
  (await anon.from("companies").select("id").eq("plot_id", 1)).data.length,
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
  (await alice.client.rpc("claim_plot", { company: "A1", plot: 2 })).error,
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
sql(
  "update private.members set role='park_admin' where user_id='" + bob.id + "'",
);
const beforeCount = (await fetch(mail + "/messages").then((r) => r.json()))
  .total;
const initial = await invoke([importRow]);
if (initial.error)
  throw Error(
    `Local roster import failed (HTTP ${initial.error.context?.status}): ${await initial.error.context?.text()}`,
  );
assert.deepEqual(initial.data.results, ["saved"]);
const repeated = await invoke([importRow]);
assert.equal(repeated.error, null);
assert.deepEqual(repeated.data.results, ["unchanged"]);
assert.ok((await invoke([importRow, { ...importRow }])).error);
assert.ok((await invoke([{ ...importRow, company_id: "ZZ" }])).error);
assert.ok((await invoke([{ ...importRow, role: "park_admin" }])).error);
assert.equal(
  (await fetch(mail + "/messages").then((r) => r.json())).total,
  beforeCount,
);
await bob.client.auth.signOut();
assert.equal((await bob.client.auth.getSession()).data.session, null);
console.log(
  "Passed local email delivery, cross-device redemption, replay, expiry, restored sessions, logout, enrollment, privacy, competing plot claims, bilateral approvals and immediate revocation.",
);
