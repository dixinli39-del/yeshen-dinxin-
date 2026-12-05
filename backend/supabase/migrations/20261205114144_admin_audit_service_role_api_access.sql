-- Expose the audit table only to the trusted backend role.
-- Public schema access is explicitly granted only to service_role; RLS stays enabled.
alter table private.admin_audit_log set schema public;
revoke all on table public.admin_audit_log from public, anon, authenticated;
grant all on table public.admin_audit_log to service_role;
comment on table public.admin_audit_log is 'RLS-protected audit trail. Only the trusted service_role backend can read or write administrator role changes.';
