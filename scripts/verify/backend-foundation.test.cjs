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
  assert.match(normalized, new RegExp(`create table if not exists public\\.${table}\\b`), `missing table: ${table}`);
  assert.match(normalized, new RegExp(`alter table public\\.${table} enable row level security`), `RLS is not enabled: ${table}`);
}

assert.match(normalized, /enabled boolean not null default false/, "consents must default to off");
assert.match(normalized, /learning_analytics/);
assert.match(normalized, /cloud_progress_sync/);
assert.match(normalized, /with check \(user_id = auth\.uid\(\) and private\.has_nocturne_consent\('learning_analytics'\)\)/, "learning events must require explicit analytics consent");
assert.match(normalized, /private\.has_nocturne_consent\('cloud_progress_sync'\)/, "cloud progress must require its own consent");


assert.match(normalized, /create policy "progress_select_own" on public\.progress_snapshots for select to authenticated using \(user_id = auth\.uid\(\) and private\.has_nocturne_consent\('cloud_progress_sync'\)\)/, "progress reads must require sync consent");
assert.match(normalized, /create policy "learning_events_delete_own"/, "users must be able to delete their own learning events");
assert.match(normalized, /create policy "editor_sessions_delete_own"/, "users must be able to delete their own editor sessions");
assert.match(normalized, /grant select, insert, delete on public\.learning_events to authenticated/);
assert.match(normalized, /grant select, insert, update, delete on public\.editor_sessions to authenticated/);

assert.match(normalized, /create schema if not exists private/);
assert.match(normalized, /revoke all on schema private from public, anon, authenticated/);
assert.match(normalized, /grant usage on schema private to anon, authenticated, service_role/);
assert.doesNotMatch(normalized, /create or replace function public\.[a-z_]+[\s\S]*?security definer/, "SECURITY DEFINER functions must not live in exposed public schema");
assert.match(normalized, /create or replace function private\.has_nocturne_consent[\s\S]*?security invoker[\s\S]*?set search_path = ''/, "consent helper must be invoker-secured in private schema");
assert.match(normalized, /create or replace function private\.generate_nocturne_weekly_reports[\s\S]*?security definer[\s\S]*?set search_path = ''/, "weekly report definer must use an empty search_path in private schema");
assert.match(normalized, /grant all on table public\.profiles[\s\S]*?to service_role/, "server role needs explicit table grants");

const reportFunction = normalized.indexOf("create or replace function private.generate_nocturne_weekly_reports");
const reportRevoke = normalized.indexOf("revoke all on function private.generate_nocturne_weekly_reports(date, date)");
const reportGrant = normalized.indexOf("grant execute on function private.generate_nocturne_weekly_reports(date, date) to service_role");
assert.ok(reportFunction >= 0 && reportRevoke > reportFunction && reportGrant > reportRevoke, "weekly report privileges must be restricted after the function exists");
assert.match(normalized, /p_end - p_start > 7/, "weekly report period must be limited to seven days");

assert.match(normalized, /revoke all on table public\\.insect_tasks, public\\.security_events from authenticated, anon, public/, "insect tasks and security events must remain server-only");
assert.match(normalized, /grant execute on function public\.generate_nocturne_weekly_reports\(date, date\) to service_role/);
assert.match(normalized, /security definer[\s\S]*?set search_path = pg_catalog, public/, "security-definer functions must pin search_path");

const roleSeedCount = (normalized.match(/^\s*\([1-7], '(scout|gatekeeper|inspector|shield|repairer|analyst|commander)'/gm) || []).length;
assert.equal(roleSeedCount, 7, "the insect hierarchy must contain exactly seven fixed roles");

assert.doesNotMatch(normalized, /^\s*(source_code|code_content|password|keystrokes)\s+/m, "private source or credential content must not become stored columns");
assert.equal((sql.match(/\$\$/g) || []).length % 2, 0, "SQL dollar-quoted blocks must be balanced");

console.log("ok  NOCTURNE backend foundation: tables, RLS, consent gates, seven roles and server-only privileges");
