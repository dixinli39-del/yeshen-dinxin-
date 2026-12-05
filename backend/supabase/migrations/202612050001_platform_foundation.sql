-- NOCTURNE·DEV platform foundation
-- Apply with Supabase SQL Editor or Supabase CLI.
-- No user source code, passwords, API keys, or keystrokes are stored here.

create extension if not exists pgcrypto;

-- Internal functions live outside the exposed Data API schemas.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated, service_role;

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (display_name is null or char_length(display_name) <= 48),
  avatar_url text check (avatar_url is null or char_length(avatar_url) <= 512),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
for each row execute function private.set_updated_at();

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, pg_catalog.left(coalesce(new.raw_user_meta_data ->> 'display_name', ''), 48))
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function private.handle_new_user() from public, anon, authenticated;
grant usage on schema private to supabase_auth_admin;
grant execute on function private.handle_new_user() to supabase_auth_admin;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function private.handle_new_user();

create table if not exists public.user_consents (
  user_id uuid not null references auth.users(id) on delete cascade,
  consent_key text not null check (consent_key in ('learning_analytics', 'cloud_progress_sync')),
  enabled boolean not null default false,
  policy_version text not null default '1',
  updated_at timestamptz not null default now(),
  primary key (user_id, consent_key)
);

drop trigger if exists user_consents_set_updated_at on public.user_consents;
create trigger user_consents_set_updated_at before update on public.user_consents
for each row execute function private.set_updated_at();

create or replace function private.has_nocturne_consent(p_key text)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select exists (
    select 1 from public.user_consents c
    where c.user_id = (select auth.uid())
      and c.consent_key = p_key
      and c.enabled = true
  );
$$;
revoke all on function private.has_nocturne_consent(text) from public, anon;
grant execute on function private.has_nocturne_consent(text) to authenticated;

create table if not exists public.learning_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null check (event_type in ('lesson_opened', 'lesson_completed', 'quiz_answered', 'challenge_completed', 'algorithm_viewed', 'bug_fixed')),
  feature_key text not null check (char_length(feature_key) between 1 and 80),
  duration_ms integer check (duration_ms is null or duration_ms between 0 and 86400000),
  score numeric(7,2) check (score is null or score between 0 and 100000),
  occurred_at timestamptz not null default now()
);
create index if not exists learning_events_user_time_idx on public.learning_events(user_id, occurred_at desc);

create table if not exists public.editor_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  language_id text not null check (char_length(language_id) between 1 and 40),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  run_count integer not null default 0 check (run_count between 0 and 10000),
  success_count integer not null default 0 check (success_count between 0 and run_count),
  check (ended_at is null or ended_at >= started_at)
);
create index if not exists editor_sessions_user_time_idx on public.editor_sessions(user_id, started_at desc);

create table if not exists public.progress_snapshots (
  user_id uuid primary key references auth.users(id) on delete cascade,
  schema_version integer not null default 1 check (schema_version = 1),
  snapshot jsonb not null,
  updated_at timestamptz not null default now(),
  check (octet_length(snapshot::text) <= 12000),
  check (jsonb_typeof(snapshot) = 'object'),
  check (snapshot ?| array['xp','level','badges','collectedLanguages','checkins','daily'])
);

create table if not exists public.runtime_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  runtime_key text not null check (char_length(runtime_key) between 1 and 48),
  language_id text not null check (char_length(language_id) between 1 and 40),
  status text not null default 'completed' check (status in ('queued','running','completed','failed','cancelled','timeout')),
  duration_ms integer check (duration_ms is null or duration_ms between 0 and 300000),
  output_bytes integer check (output_bytes is null or output_bytes between 0 and 1048576),
  source_hash text check (source_hash is null or source_hash ~ '^[a-f0-9]{64}$'),
  created_at timestamptz not null default now()
);
create index if not exists runtime_jobs_user_time_idx on public.runtime_jobs(user_id, created_at desc);

create table if not exists public.insect_levels (
  level smallint primary key check (level between 1 and 7),
  code text unique not null,
  display_name text not null,
  responsibility text not null
);

insert into public.insect_levels(level, code, display_name, responsibility) values
  (1, 'scout', '侦察虫', '监测经授权的运行指标与异常事件'),
  (2, 'gatekeeper', '守门虫', '身份、会话与权限边界检查'),
  (3, 'inspector', '巡检虫', '检查服务健康、数据库与 API 指标'),
  (4, 'shield', '盾甲虫', '执行限流、隔离与防护策略建议'),
  (5, 'repairer', '修复虫', '提出经过测试、审批后可回滚的修复任务'),
  (6, 'analyst', '分析虫', '分析学习事件、错误趋势与性能指标'),
  (7, 'commander', '统领虫', '协调任务并生成周期报告')
on conflict (level) do update set
  code = excluded.code,
  display_name = excluded.display_name,
  responsibility = excluded.responsibility;

create table if not exists public.insect_tasks (
  id uuid primary key default gen_random_uuid(),
  parent_task_id uuid references public.insect_tasks(id) on delete set null,
  agent_level smallint not null references public.insect_levels(level),
  task_type text not null check (char_length(task_type) between 1 and 80),
  status text not null default 'queued' check (status in ('queued','running','succeeded','failed','cancelled')),
  priority smallint not null default 50 check (priority between 1 and 100),
  attempts smallint not null default 0 check (attempts between 0 and 3),
  input_summary jsonb not null default '{}'::jsonb check (octet_length(input_summary::text) <= 4000),
  result_summary jsonb check (result_summary is null or octet_length(result_summary::text) <= 4000),
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz
);
create index if not exists insect_tasks_queue_idx on public.insect_tasks(status, priority desc, created_at);

-- Enforce the fixed seven-level hierarchy in the database, not only in worker code.
create or replace function private.enforce_insect_task_hierarchy()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_parent_level smallint;
begin
  if tg_op = 'UPDATE' then
    if new.agent_level <> old.agent_level then
      raise exception 'Insect task level is immutable';
    end if;
  end if;

  if new.agent_level = 1 then
    if new.parent_task_id is not null then
      raise exception 'Level 1 insect tasks cannot have a parent';
    end if;
    return new;
  end if;

  if new.parent_task_id is null then
    raise exception 'Insect task levels 2-7 require a parent from the previous level';
  end if;

  select t.agent_level
    into v_parent_level
    from public.insect_tasks t
    where t.id = new.parent_task_id;

  if v_parent_level is null or v_parent_level <> new.agent_level - 1 then
    raise exception 'Insect task parent must be exactly one level above';
  end if;

  return new;
end;
$$;
revoke all on function private.enforce_insect_task_hierarchy() from public, anon, authenticated;
grant execute on function private.enforce_insect_task_hierarchy() to service_role;

drop trigger if exists insect_task_hierarchy_guard on public.insect_tasks;
create trigger insect_task_hierarchy_guard
before insert or update of parent_task_id, agent_level
on public.insect_tasks
for each row execute function private.enforce_insect_task_hierarchy();

create table if not exists public.security_events (
  id uuid primary key default gen_random_uuid(),
  severity text not null check (severity in ('info','low','medium','high','critical')),
  event_code text not null check (char_length(event_code) between 1 and 80),
  source text not null check (char_length(source) between 1 and 80),
  summary text not null check (char_length(summary) <= 1000),
  created_at timestamptz not null default now(),
  acknowledged_at timestamptz
);
create index if not exists security_events_time_idx on public.security_events(created_at desc);

create or replace function private.notify_nocturne_security_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.severity in ('high', 'critical') then
    perform pg_catalog.pg_notify(
      'nocturne_security_alert',
      pg_catalog.json_build_object('event_id', new.id, 'severity', new.severity, 'event_code', new.event_code)::text
    );
  end if;
  return new;
end;
$$;
revoke all on function private.notify_nocturne_security_event() from public, anon, authenticated;
grant execute on function private.notify_nocturne_security_event() to service_role;

drop trigger if exists security_event_notify on public.security_events;
create trigger security_event_notify after insert on public.security_events
for each row execute function private.notify_nocturne_security_event();

create table if not exists public.weekly_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  period_start date not null,
  period_end date not null,
  report jsonb not null check (octet_length(report::text) <= 12000),
  generated_at timestamptz not null default now(),
  unique (user_id, period_start, period_end),
  check (period_end >= period_start)
);
create index if not exists weekly_reports_user_period_idx on public.weekly_reports(user_id, period_end desc);

alter table public.profiles enable row level security;
alter table public.user_consents enable row level security;
alter table public.learning_events enable row level security;
alter table public.editor_sessions enable row level security;
alter table public.progress_snapshots enable row level security;
alter table public.runtime_jobs enable row level security;
alter table public.insect_levels enable row level security;
alter table public.insect_tasks enable row level security;
alter table public.security_events enable row level security;
alter table public.weekly_reports enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select to authenticated using (id = auth.uid());
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "consents_select_own" on public.user_consents;
create policy "consents_select_own" on public.user_consents for select to authenticated using (user_id = auth.uid());
drop policy if exists "consents_insert_own" on public.user_consents;
create policy "consents_insert_own" on public.user_consents for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "consents_update_own" on public.user_consents;
create policy "consents_update_own" on public.user_consents for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "consents_delete_own" on public.user_consents;
create policy "consents_delete_own" on public.user_consents for delete to authenticated using (user_id = auth.uid());

drop policy if exists "learning_events_select_own" on public.learning_events;
create policy "learning_events_select_own" on public.learning_events for select to authenticated using (user_id = auth.uid());
drop policy if exists "learning_events_insert_with_consent" on public.learning_events;
create policy "learning_events_insert_with_consent" on public.learning_events for insert to authenticated with check (user_id = auth.uid() and private.has_nocturne_consent('learning_analytics'));
drop policy if exists "learning_events_delete_own" on public.learning_events;
create policy "learning_events_delete_own" on public.learning_events for delete to authenticated using (user_id = auth.uid());

drop policy if exists "editor_sessions_select_own" on public.editor_sessions;
create policy "editor_sessions_select_own" on public.editor_sessions for select to authenticated using (user_id = auth.uid());
drop policy if exists "editor_sessions_insert_with_consent" on public.editor_sessions;
create policy "editor_sessions_insert_with_consent" on public.editor_sessions for insert to authenticated with check (user_id = auth.uid() and private.has_nocturne_consent('learning_analytics'));
drop policy if exists "editor_sessions_update_own" on public.editor_sessions;
create policy "editor_sessions_update_own" on public.editor_sessions for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid() and private.has_nocturne_consent('learning_analytics'));
drop policy if exists "editor_sessions_delete_own" on public.editor_sessions;
create policy "editor_sessions_delete_own" on public.editor_sessions for delete to authenticated using (user_id = auth.uid());

drop policy if exists "progress_select_own" on public.progress_snapshots;
create policy "progress_select_own" on public.progress_snapshots for select to authenticated using (user_id = auth.uid() and private.has_nocturne_consent('cloud_progress_sync'));
drop policy if exists "progress_write_with_consent" on public.progress_snapshots;
create policy "progress_write_with_consent" on public.progress_snapshots for all to authenticated
using (user_id = auth.uid() and private.has_nocturne_consent('cloud_progress_sync'))
with check (user_id = auth.uid() and private.has_nocturne_consent('cloud_progress_sync'));

drop policy if exists "runtime_jobs_select_own" on public.runtime_jobs;
create policy "runtime_jobs_select_own" on public.runtime_jobs for select to authenticated using (user_id = auth.uid());
drop policy if exists "runtime_jobs_insert_own" on public.runtime_jobs;
create policy "runtime_jobs_insert_own" on public.runtime_jobs for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "weekly_reports_select_own" on public.weekly_reports;
create policy "weekly_reports_select_own" on public.weekly_reports for select to authenticated using (user_id = auth.uid());

-- The seven role definitions are visible to signed-in users; task execution remains service-side only.
drop policy if exists "insect_levels_read_authenticated" on public.insect_levels;
create policy "insect_levels_read_authenticated" on public.insect_levels for select to authenticated using (true);

revoke all on table public.profiles, public.user_consents, public.learning_events, public.editor_sessions, public.progress_snapshots, public.runtime_jobs, public.insect_levels, public.insect_tasks, public.security_events, public.weekly_reports from public, anon;
revoke all on table public.insect_tasks, public.security_events from authenticated, anon, public;
create or replace function private.generate_nocturne_weekly_reports(p_start date, p_end date)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if p_end < p_start or p_end - p_start > 6 then
    raise exception 'Invalid report period';
  end if;

  insert into public.weekly_reports(user_id, period_start, period_end, report)
  select u.id,
         p_start,
         p_end,
         pg_catalog.jsonb_build_object(
           'learning_event_count', coalesce(le.event_count, 0),
           'active_days', coalesce(le.active_days, 0),
           'total_learning_ms', coalesce(le.total_ms, 0),
           'editor_sessions', coalesce(es.session_count, 0),
           'runs', coalesce(es.run_count, 0),
           'successful_runs', coalesce(es.success_count, 0)
         )
  from auth.users u
  left join lateral (
    select count(*)::integer as event_count,
           count(distinct occurred_at::date)::integer as active_days,
           coalesce(sum(duration_ms), 0)::bigint as total_ms
    from public.learning_events
    where user_id = u.id and occurred_at::date between p_start and p_end
  ) le on true
  left join lateral (
    select count(*)::integer as session_count,
           coalesce(sum(run_count), 0)::integer as run_count,
           coalesce(sum(success_count), 0)::integer as success_count
    from public.editor_sessions
    where user_id = u.id and started_at::date between p_start and p_end
  ) es on true
  where exists (
    select 1 from public.user_consents c
    where c.user_id = u.id and c.consent_key = 'learning_analytics' and c.enabled = true
  )
  on conflict (user_id, period_start, period_end)
  do update set report = excluded.report, generated_at = pg_catalog.now();

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function private.generate_nocturne_weekly_reports(date, date) from public, anon, authenticated;
grant execute on function private.generate_nocturne_weekly_reports(date, date) to service_role;

grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.user_consents to authenticated;
grant select, insert, delete on public.learning_events to authenticated;
grant select, insert, update, delete on public.editor_sessions to authenticated;
grant select, insert, update, delete on public.progress_snapshots to authenticated;
grant select, insert on public.runtime_jobs to authenticated;
grant select on public.insect_levels to authenticated;
grant select on public.weekly_reports to authenticated;


-- Explicit server-side grants, independent of project default privileges.
grant all on table public.profiles, public.user_consents, public.learning_events,
  public.editor_sessions, public.progress_snapshots, public.runtime_jobs,
  public.insect_levels, public.insect_tasks, public.security_events,
  public.weekly_reports to service_role;

-- Keep internal trigger/helper functions out of the exposed Data API.
revoke all on function private.set_updated_at() from public, anon;
grant execute on function private.set_updated_at() to authenticated, service_role;

-- Generate one report every Monday for the previous complete Monday-Sunday period.
create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;

select cron.schedule(
  'nocturne-weekly-reports',
  '0 2 * * 1',
  'select private.generate_nocturne_weekly_reports(current_date - 7, current_date - 1);'
);
