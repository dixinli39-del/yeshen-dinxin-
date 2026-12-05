import { createClient } from "npm:@supabase/supabase-js@2";

const BOOTSTRAP_EMAIL_SHA256 = "75d4a2bf207d2188949386da8c44475e3e73ea49237a142af40ee3ce7e07f8fa";
const ALLOWED_ROLES = new Set(["super_admin", "admin", "moderator", "reviewer", "user"]);
const ADMIN_ROLES = new Set(["super_admin", "admin"]);

function corsHeaders(origin: string | null) {
  const allowed = origin === "https://yeshan.pages.dev" ||
    (origin !== null && /^https:\/\/[a-z0-9-]+\.yeshan\.pages\.dev$/.test(origin)) ||
    origin === "http://localhost:3000" ||
    origin === "http://127.0.0.1:5500";
  return {
    "Access-Control-Allow-Origin": allowed && origin ? origin : "https://yeshan.pages.dev",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin"
  };
}

function reply(body: unknown, status: number, cors: Record<string, string>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" }
  });
}

async function sha256(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value.toLowerCase()));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function allUsers(admin: any) {
  const users: any[] = [];
  for (let page = 1; page <= 100; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const batch = data.users || [];
    users.push(...batch);
    if (batch.length < 1000) break;
  }
  return users;
}

Deno.serve(async (req: Request) => {
  const cors = corsHeaders(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405, cors);

  try {
    const url = Deno.env.get("SUPABASE_URL") ?? "";
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    if (!url || !anonKey || !serviceKey) throw new Error("Server auth environment is incomplete.");

    const authorization = req.headers.get("Authorization") || "";
    const token = authorization.replace(/^Bearer\s+/i, "");
    if (!token || token === authorization) return reply({ error: "Authentication required." }, 401, cors);

    const authClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authData, error: authError } = await authClient.auth.getUser(token);
    if (authError || !authData.user) return reply({ error: "Session invalid or expired." }, 401, cors);
    const caller = authData.user;
    const callerEmail = String(caller.email || "").toLowerCase();
    const callerRole = String(caller.app_metadata?.role || "user");

    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || "");

    if (action === "bootstrap-status") {
      if (!caller.email_confirmed_at || await sha256(callerEmail) !== BOOTSTRAP_EMAIL_SHA256) {
        return reply({ ok: true, canBootstrap: false }, 200, cors);
      }
      const users = await allUsers(admin);
      const existingSuper = users.find((u: any) => u.app_metadata?.role === "super_admin");
      return reply({ ok: true, canBootstrap: !existingSuper || existingSuper.id === caller.id }, 200, cors);
    }

    if (action === "bootstrap") {
      if (await sha256(callerEmail) !== BOOTSTRAP_EMAIL_SHA256) return reply({ error: "This account is not on the super-admin bootstrap allowlist." }, 403, cors);
      if (!caller.email_confirmed_at) return reply({ error: "Verify the mailbox before initializing the super administrator." }, 403, cors);
      const users = await allUsers(admin);
      const existingSuper = users.find((u: any) => u.app_metadata?.role === "super_admin");
      if (existingSuper && existingSuper.id !== caller.id) {
        return reply({ error: "A super administrator is already initialized. Contact the existing owner." }, 409, cors);
      }
      const nextMetadata = { ...(caller.app_metadata || {}), role: "super_admin" };
      const { data, error } = await admin.auth.admin.updateUserById(caller.id, { app_metadata: nextMetadata });
      if (error) throw error;
      const { error: profileError } = await admin.from("profiles").upsert({ id: caller.id, display_name: "夜神" });
      if (profileError) throw profileError;
      await admin.from("admin_audit_log").insert({
        actor_user_id: caller.id, target_user_id: caller.id,
        action: "bootstrap_super_admin", old_role: callerRole, new_role: "super_admin",
        details: { bootstrap: true }
      });
      return reply({ ok: true, role: data.user.app_metadata?.role, message: "Super administrator initialized. Sign out and sign in again to refresh the role claim." }, 200, cors);
    }

    if (!ADMIN_ROLES.has(callerRole)) return reply({ error: "Administrator permission required." }, 403, cors);

    if (action === "overview") {
      const users = await allUsers(admin);
      const [profiles, consents, events, sessions, jobs] = await Promise.all([
        admin.from("profiles").select("*", { count: "exact", head: true }),
        admin.from("user_consents").select("*", { count: "exact", head: true }),
        admin.from("learning_events").select("*", { count: "exact", head: true }),
        admin.from("editor_sessions").select("*", { count: "exact", head: true }),
        admin.from("runtime_jobs").select("*", { count: "exact", head: true })
      ]);
      for (const result of [profiles, consents, events, sessions, jobs]) if (result.error) throw result.error;
      const byRole = users.reduce((acc: Record<string, number>, u: any) => {
        const role = String(u.app_metadata?.role || "user");
        acc[role] = (acc[role] || 0) + 1;
        return acc;
      }, {});
      return reply({
        ok: true, role: callerRole,
        metrics: {
          users: users.length, profiles: profiles.count || 0, consentRecords: consents.count || 0,
          learningEvents: events.count || 0, editorSessions: sessions.count || 0, runtimeJobs: jobs.count || 0
        },
        roles: byRole,
        users: users.slice().sort((a: any, b: any) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, 30).map((u: any) => ({
          id: u.id, email: u.email, role: String(u.app_metadata?.role || "user"),
          created_at: u.created_at, last_sign_in_at: u.last_sign_in_at,
          email_confirmed: !!u.email_confirmed_at
        }))
      }, 200, cors);
    }

    if (action === "set-role") {
      if (callerRole !== "super_admin") return reply({ error: "Only the super administrator can change roles." }, 403, cors);
      const email = String(body.email || "").trim().toLowerCase();
      const role = String(body.role || "");
      if (!email || email.length > 254 || !email.includes("@") || !ALLOWED_ROLES.has(role)) {
        return reply({ error: "A valid email and supported role are required." }, 400, cors);
      }
      if (await sha256(email) === BOOTSTRAP_EMAIL_SHA256 && role !== "super_admin") {
        return reply({ error: "The bootstrap owner cannot be demoted through this panel." }, 403, cors);
      }
      const users = await allUsers(admin);
      const target = users.find((u: any) => String(u.email || "").toLowerCase() === email);
      if (!target) return reply({ error: "No account found for that email." }, 404, cors);
      if (target.id === caller.id && role !== "super_admin") {
        return reply({ error: "You cannot remove your own super-administrator role here." }, 403, cors);
      }
      const oldRole = String(target.app_metadata?.role || "user");
      const nextMetadata = { ...(target.app_metadata || {}), role };
      const { data, error } = await admin.auth.admin.updateUserById(target.id, { app_metadata: nextMetadata });
      if (error) throw error;
      const { error: auditError } = await admin.from("admin_audit_log").insert({
        actor_user_id: caller.id, target_user_id: target.id, action: "set_role",
        old_role: oldRole, new_role: role, details: { target_email: email }
      });
      if (auditError) throw auditError;
      return reply({ ok: true, email, role: data.user.app_metadata?.role, message: "Role updated. The target user must refresh their session." }, 200, cors);
    }

    if (action === "audit") {
      if (callerRole !== "super_admin" && callerRole !== "admin") return reply({ error: "Audit access denied." }, 403, cors);
      const { data, error } = await admin.from("admin_audit_log")
        .select("id,actor_user_id,target_user_id,action,old_role,new_role,details,created_at")
        .order("created_at", { ascending: false }).limit(50);
      if (error) throw error;
      return reply({ ok: true, entries: data || [] }, 200, cors);
    }

    return reply({ error: "Unknown action." }, 400, cors);
  } catch (error) {
    console.error("admin-control error", error);
    return reply({ error: error instanceof Error ? error.message : "Internal server error." }, 500, cors);
  }
});
