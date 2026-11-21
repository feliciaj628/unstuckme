-- long-term goals with a due date are no longer always projects: the Hub's
-- own goals live in the user's synced settings (user_settings.data.longGoals).
-- the goal-reminders edge function (service_role) reads them from there, so
-- it needs read access to user_settings. run before deploying that function,
-- or it fails with "permission denied for table user_settings". safe to
-- re-run. (Also folded into ../schema.sql for fresh setups.)

grant select on public.user_settings to service_role;
