import { createClient } from "npm:@supabase/supabase-js@2.120.0";
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, content-type, x-client-info",
  "Content-Type": "application/json",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers });
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  const url = Deno.env.get("SUPABASE_URL")!,
    auth = req.headers.get("authorization") ?? "";
  const caller = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: auth } },
  });
  const {
    data: { user },
  } = await caller.auth.getUser(auth.replace(/^Bearer /i, ""));
  if (!user) return reply({ error: "Sign in required" }, 401);
  const { data: membership } = await caller.rpc("my_membership");
  if (membership?.[0]?.role !== "park_admin")
    return reply({ error: "Administrator required" }, 403);
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
  try {
    const { rows, replace } = await req.json();
    if (!Array.isArray(rows) || !rows.length || rows.length > 300)
      return reply({ error: "Invalid batch" }, 400);
    const { data: companies, error: readError } = await caller
      .from("companies")
      .select("id");
    if (readError) return reply({ error: "Directory unavailable" }, 503);
    const allowed = new Set(
      (Deno.env.get("STUDENT_DOMAINS") || "uab.cat")
        .toLowerCase()
        .split(",")
        .map((x) => x.trim()),
    );
    const seen = new Set<string>();
    const { data: directory, error: dirError } =
      await caller.rpc("student_directory");
    if (dirError) return reply({ error: "Directory unavailable" }, 503);
    for (const row of rows) {
      const email = String(row.email).trim().toLowerCase();
      row.email = email;
      if (
        !/^[^\s@]+@[^\s@]+$/.test(email) ||
        !allowed.has(email.split("@")[1]) ||
        seen.has(email) ||
        !["company_admin", "company_member"].includes(row.role) ||
        !companies?.some((c) => c.id === row.company_id) ||
        typeof row.display_name !== "string" ||
        row.display_name.length > 100
      )
        return reply({ error: "Invalid student batch" }, 400);
      seen.add(email);
      const prior = directory.find((s: { email: string }) => s.email === email);
      if (
        prior &&
        (prior.role === "park_admin" ||
          (!replace &&
            (prior.company_id !== row.company_id ||
              prior.role !== row.role ||
              prior.display_name !== row.display_name ||
              !prior.active)))
      )
        return reply(
          { error: "Existing membership needs explicit update" },
          409,
        );
    }
    const results = [];
    for (const row of rows) {
      if (
        !directory.some((entry: { email: string }) => entry.email === row.email)
      ) {
        const permission = await caller.rpc("allow_enrollment", {
          address: row.email,
        });
        if (permission.error) {
          results.push("failed");
          continue;
        }
        const { error } = await admin.auth.admin.createUser({
          email: row.email,
          email_confirm: false,
        });
        if (
          error &&
          !["email_exists", "user_already_exists"].includes(error.code ?? "")
        ) {
          results.push("failed");
          continue;
        }
      }
      const result = await caller.rpc("manage_student", {
        address: row.email,
        company: row.company_id,
        new_role: row.role,
        display: row.display_name,
        enabled: true,
        replace_existing: replace === true,
      });
      results.push(result.error ? "failed" : result.data);
    }
    return reply({ results });
  } catch {
    return reply({ error: "Invalid import request" }, 400);
  }
});
