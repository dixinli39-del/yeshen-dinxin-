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
assert.match(normalized, /with check \(user_id = auth\.uid\(\) and public\.has_nocturne_consent\('learning_analytics'\)\)/, "learning events must require explicit analytics consent");
assert.match(normalized, /public\.has_nocturne_consent\('cloud_progress_sync'\)/, "cloud progress must require its own consent");


assert.match(normalized, /create policy "progress_select_own" on public\.progress_snapshots for select to authenticated using \(user_id = auth\.uid\(\) and public\.has_nocturne_consent\('cloud_progress_sync'\)\)/, "progress reads must require sync consent");
assert.match(normalized, /create policy "learning_events_delete_own"/, "users must be able to delete their own learning events");
assert.match(normalized, /create policy "editor_sessions_delete_own"/, "users must be able to delete their own editor sessions");
assert.match(normalized, /grant select, insert, delete on public\.learning_events to authenticated/);
assert.match(normalized, /grant select, insert, update, delete on public\.editor_sessions to authenticated/);

const reportFunction = normalized.indexOf("create or replace function public.generate_nocturne_weekly_reports");
const reportRevoke = normalized.indexOf("revoke all on function public.generate_nocturne_weekly_reports(date, date)");
const reportGrant = normalized.indexOf("grant execute on function public.generate_nocturne_weekly_reports(date, date) to service_role");
assert.ok(reportFunction >= 0 && reportRevoke > reportFunction && reportGrant > reportRevoke, "weekly report privileges must be restricted after the function exists");
assert.match(normalized, /p_end - p_start > 7/, "weekly report period must be limited to seven days");

assert.match(normalized, /revoke all on public\.insect_tasks, public\.security_events from anon, authenticated/, "insect tasks and security events must remain server-only");
assert.match(normalized, /grant execute on function public\.generate_nocturne_weekly_reports\(date, date\) to service_role/);
assert.match(normalized, /security definer[\s\S]*?set search_path = pg_catalog, public/, "security-definer functions must pin search_path");

const roleSeedCount = (normalized.match(/^\s*\([1-7], '(scout|gatekeeper|inspector|shield|repairer|analyst|commander)'/gm) || []).length;
assert.equal(roleSeedCount, 7, "the insect hierarchy must contain exactly seven fixed roles");

assert.doesNotMatch(normalized, /^\s*(source_code|code_content|password|keystrokes)\s+/m, "private source or credential content must not become stored columns");
assert.equal((sql.match(/\$\$/g) || []).length % 2, 0, "SQL dollar-quoted blocks must be balanced");

console.log("ok  NOCTURNE backend foundation: tables, RLS, consent gates, seven roles and server-only privileges");
