-- Administrator role bootstrap audit foundation.
-- Privileged role claims are stored in auth.users.raw_app_meta_data by the
-- trusted admin-control Edge Function; never accept roles from user_metadata.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.admin_audit_log (
  id bigint generated always as identity primary key,
  actor_user_id uuid references auth.users(id) on delete set null,
  target_user_id uuid references auth.users(id) on delete set null,
  action text not null check (char_length(action) between 1 and 80),
  old_role text,
  new_role text,
  details jsonb not null default '{}'::jsonb check (octet_length(details::text) <= 4000),
  created_at timestamptz not null default now()
);

alter table private.admin_audit_log enable row level security;
revoke all on table private.admin_audit_log from public, anon, authenticated;
comment on table private.admin_audit_log is 'Private audit trail for trusted server-side administrator role changes.';

create index if not exists admin_audit_log_created_at_idx
  on private.admin_audit_log (created_at desc);
create index if not exists admin_audit_log_target_user_idx
  on private.admin_audit_log (target_user_id, created_at desc);
