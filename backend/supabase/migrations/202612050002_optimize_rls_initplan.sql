-- Optimize auth.uid() evaluation in row-level security policies.
-- progress_write_with_consent already covers SELECT, so remove the redundant SELECT policy.
drop policy if exists "progress_select_own" on public.progress_snapshots;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select to authenticated using (id = (select auth.uid()));
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists "consents_select_own" on public.user_consents;
create policy "consents_select_own" on public.user_consents for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "consents_insert_own" on public.user_consents;
create policy "consents_insert_own" on public.user_consents for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "consents_update_own" on public.user_consents;
create policy "consents_update_own" on public.user_consents for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "consents_delete_own" on public.user_consents;
create policy "consents_delete_own" on public.user_consents for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists "learning_events_select_own" on public.learning_events;
create policy "learning_events_select_own" on public.learning_events for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "learning_events_insert_with_consent" on public.learning_events;
create policy "learning_events_insert_with_consent" on public.learning_events for insert to authenticated with check (user_id = (select auth.uid()) and private.has_nocturne_consent('learning_analytics'));
drop policy if exists "learning_events_delete_own" on public.learning_events;
create policy "learning_events_delete_own" on public.learning_events for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists "editor_sessions_select_own" on public.editor_sessions;
create policy "editor_sessions_select_own" on public.editor_sessions for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "editor_sessions_insert_with_consent" on public.editor_sessions;
create policy "editor_sessions_insert_with_consent" on public.editor_sessions for insert to authenticated with check (user_id = (select auth.uid()) and private.has_nocturne_consent('learning_analytics'));
drop policy if exists "editor_sessions_update_own" on public.editor_sessions;
create policy "editor_sessions_update_own" on public.editor_sessions for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and private.has_nocturne_consent('learning_analytics'));
drop policy if exists "editor_sessions_delete_own" on public.editor_sessions;
create policy "editor_sessions_delete_own" on public.editor_sessions for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists "progress_write_with_consent" on public.progress_snapshots;
create policy "progress_write_with_consent" on public.progress_snapshots for all to authenticated
using (user_id = (select auth.uid()) and private.has_nocturne_consent('cloud_progress_sync'))
with check (user_id = (select auth.uid()) and private.has_nocturne_consent('cloud_progress_sync'));

drop policy if exists "runtime_jobs_select_own" on public.runtime_jobs;
create policy "runtime_jobs_select_own" on public.runtime_jobs for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "runtime_jobs_insert_own" on public.runtime_jobs;
create policy "runtime_jobs_insert_own" on public.runtime_jobs for insert to authenticated with check (user_id = (select auth.uid()));

drop policy if exists "weekly_reports_select_own" on public.weekly_reports;
create policy "weekly_reports_select_own" on public.weekly_reports for select to authenticated using (user_id = (select auth.uid()));
