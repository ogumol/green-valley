import { validateAdmins } from "../_shared/adminRows.ts";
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
  const body = await req.json().catch(() => null);
  if (body?.mode !== "preview" && body?.mode !== "commit")
    return reply({ error: "Invalid mode" }, 400);
  const { rows, errors } = validateAdmins(body.rows);
  if (errors.length) return reply({ errors }, 400);
  const committing = body.mode === "commit";
  const { data: flags, error } = await caller.rpc("admin_import_check", {
    addresses: rows.map((r) => r.email),
    committing,
  });
  if (
    error ||
    !Array.isArray(flags) ||
    flags.length !== rows.length ||
    flags.some((v) => typeof v !== "boolean")
  )
    return reply({ error: "Directory unavailable" }, 503);
  const results: string[] = [];
  for (const [i, row] of rows.entries()) {
    if (flags[i]) {
      results.push("Existing · skipped");
      continue;
    }
    if (!committing) {
      results.push("New");
      continue;
    }
    try {
      const permit = await caller.rpc("allow_enrollment", {
        address: row.email,
      });
      if (permit.error) {
        results.push("Error · enrollment denied");
        continue;
      }
      const { data, error } = await admin.auth.admin.createUser({
        email: row.email,
        email_confirm: false,
        app_metadata: {
          green_valley_admin_import: {
            actor: user.id,
            role: row.role,
            email: row.email,
            name: row.display_name,
          },
        },
      });
      results.push(
        data.user && !error
          ? "Created"
          : error?.code === "email_exists"
            ? "Existing · skipped"
            : "Error · verify directory",
      );
    } catch {
      results.push("Error · verify directory");
    }
  }
  // Do not report success unless the membership trigger also ran.
  if (results.includes("Created")) {
    const { data: directory } = await caller.rpc("student_directory");
    const verified = new Set<string>();
    if (Array.isArray(directory)) {
      for (const entry of directory) {
        if (
          entry.active &&
          entry.role === "park_admin" &&
          entry.company_id === null
        )
          verified.add(entry.email.toLowerCase());
      }
    }
    rows.forEach((row, i) => {
      if (results[i] === "Created" && !verified.has(row.email))
        results[i] = "Error · verify directory";
    });
  }
  return reply({ results });
});
