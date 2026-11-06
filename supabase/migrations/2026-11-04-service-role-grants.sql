-- the edge functions (goal-reminders, reminders-unsubscribe) use the
-- service_role key. this project doesn't auto-grant tables to it, so without
-- these they fail with "permission denied for table ...". safe to re-run.
-- (Also folded into ../schema.sql for fresh setups.)

-- goal-reminders: reads deadline goals, the day's send log and opt-outs;
-- logs each sent reminder
grant select on public.projects to service_role;
grant select, insert, update on public.goal_reminder_log to service_role;

-- goal-reminders reads opt-outs; reminders-unsubscribe records them
grant select, insert, update on public.reminder_opt_outs to service_role;
