"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const migrationPath = path.join(__dirname, "../../backend/supabase/migrations/202612050001_platform_foundation.sql");
const sql = fs.readFileSync(migrationPath, "utf8");
const normalized = sql.toLowerCase();

const tables = [
  "profiles",
  "user_consents",
  "learning_events",
  "editor_sessions",
  "progress_snapshots",
  "runtime_jobs",
  "insect_levels",
  "insect_tasks",
  "security_events",
  "weekly_reports"
];

for (const table of tables) {
  assert.ok(normalized.includes(`create table if not exists public.${table} (`), `missing table: ${table}`);
  assert.ok(normalized.includes(`alter table public.${table} enable row level security`), `RLS is not enabled: ${table}`);
}

assert.ok(normalized.includes("enabled boolean not null default false"), "consents must default to off");
assert.ok(normalized.includes("'learning_analytics'"));
assert.ok(normalized.includes("'cloud_progress_sync'"));
assert.ok(normalized.includes("private.has_nocturne_consent('learning_analytics')"), "learning event writes must require analytics consent");
assert.ok(normalized.includes("private.has_nocturne_consent('cloud_progress_sync')"), "cloud progress access must require sync consent");
assert.ok(!normalized.includes("public.has_nocturne_consent"), "consent helper must not be in the exposed public schema");

assert.ok(normalized.includes("create policy \"progress_select_own\" on public.progress_snapshots for select to authenticated using (user_id = auth.uid() and private.has_nocturne_consent('cloud_progress_sync'))"), "progress reads must require sync consent");
assert.ok(normalized.includes("create policy \"learning_events_delete_own\""), "users must be able to delete their own learning events");
assert.ok(normalized.includes("create policy \"editor_sessions_delete_own\""), "users must be able to delete their own editor sessions");
assert.ok(normalized.includes("grant select, insert, delete on public.learning_events to authenticated"));
assert.ok(normalized.includes("grant select, insert, update, delete on public.editor_sessions to authenticated"));

assert.ok(normalized.includes("create schema if not exists private"));
assert.ok(normalized.includes("revoke all on schema private from public, anon, authenticated"));
assert.ok(normalized.includes("grant usage on schema private to authenticated, service_role"));
assert.ok(normalized.includes("revoke all on table public.profiles, public.user_consents, public.learning_events, public.editor_sessions, public.progress_snapshots, public.runtime_jobs, public.insect_levels, public.insect_tasks, public.security_events, public.weekly_reports from public, anon;"));
assert.ok(normalized.includes("revoke all on table public.insect_tasks, public.security_events from authenticated, anon, public;"), "insect task and security event tables must be server-only");
assert.ok(normalized.includes("grant all on table public.profiles, public.user_consents, public.learning_events,"));
assert.ok(normalized.includes("private.enforce_insect_task_hierarchy()"), "the database must enforce the insect task hierarchy");
assert.ok(normalized.includes("before insert or update of parent_task_id, agent_level"), "parent links and levels must be validated before writes");
assert.ok(normalized.includes("new.agent_level <> old.agent_level"), "insect task levels must be immutable after creation");
assert.ok(normalized.includes("new.agent_level - 1"), "each child task must descend from exactly the previous level");
assert.ok(normalized.includes("insect_task_hierarchy_guard"), "the hierarchy validation trigger must be installed");
assert.ok(normalized.includes("grant execute on function private.handle_new_user() to supabase_auth_admin"));
assert.ok(normalized.includes("grant execute on function private.enforce_insect_task_hierarchy() to service_role"));
assert.ok(normalized.includes("grant execute on function private.notify_nocturne_security_event() to service_role"));
assert.ok(normalized.includes("grant execute on function private.set_updated_at() to authenticated, service_role"));

const functionBlocks = [...normalized.matchAll(/create or replace function (public|private)\.([a-z_]+)\([\s\S]*?\n\$\$;/g)];
assert.equal(functionBlocks.length, 6, "all SQL function bodies must be complete and balanced");
const definerFunctions = functionBlocks.filter(match => match[0].includes("security definer"));
assert.equal(definerFunctions.length, 3, "only the auth trigger, security notification trigger, and report worker should be SECURITY DEFINER");
for (const match of definerFunctions) {
  assert.equal(match[1], "private", `SECURITY DEFINER function ${match[2]} must not be in the exposed public schema`);
  assert.ok(match[0].includes("set search_path = ''"), `SECURITY DEFINER function ${match[2]} must use an empty search_path`);
}
assert.ok(functionBlocks.some(match => match[2] === "has_nocturne_consent" && match[0].includes("security invoker")), "consent helper must use SECURITY INVOKER");

const reportFunction = normalized.indexOf("create or replace function private.generate_nocturne_weekly_reports");
const reportRevoke = normalized.indexOf("revoke all on function private.generate_nocturne_weekly_reports(date, date)");
const reportGrant = normalized.indexOf("grant execute on function private.generate_nocturne_weekly_reports(date, date) to service_role");
assert.ok(reportFunction >= 0 && reportRevoke > reportFunction && reportGrant > reportRevoke, "weekly report privileges must be restricted after the function exists");
assert.ok(normalized.includes("p_end - p_start > 6"), "weekly report period must be limited to seven calendar days");
assert.ok(normalized.includes("create extension if not exists pg_cron with schema pg_catalog"), "pg_cron must be installed for automatic weekly reports");
assert.ok(normalized.includes("'nocturne-weekly-reports'"));
assert.ok(normalized.includes("'0 2 * * 1'"), "weekly reports must run every Monday at 02:00 UTC");
assert.ok(normalized.includes("current_date - 7, current_date - 1"), "report schedule must cover the previous complete seven-day period");

const roleSeedCount = (normalized.match(/^\s*\([1-7], '(scout|gatekeeper|inspector|shield|repairer|analyst|commander)'/gm) || []).length;
assert.equal(roleSeedCount, 7, "the insect hierarchy must contain exactly seven fixed roles");

assert.doesNotMatch(normalized, /^\s*(source_code|code_content|password|keystrokes)\s+/m, "private source or credential content must not become stored columns");
assert.equal((sql.match(/\$\$/g) || []).length, 12, "SQL dollar-quoted function blocks must be balanced");

console.log("ok  NOCTURNE backend foundation: tables, RLS, consent gates, private functions, seven roles and server-only grants");
