-- Run in Supabase dashboard → SQL Editor, AFTER deploying the goal-reminders
-- function (see scripts/setup-goal-reminders.sh). Calls it once a day at
-- 13:00 UTC (morning in the Americas). Replace both placeholders first:
--   <CRON_SECRET>  the same value you set with `supabase secrets set`
-- Safe to re-run: it replaces the existing schedule.

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule('goal-reminders')
where exists (select 1 from cron.job where jobname = 'goal-reminders');

select cron.schedule(
  'goal-reminders',
  '0 13 * * *',
  $$
  select net.http_post(
    url := 'https://ckkdgtsekegwpmnyrtuk.supabase.co/functions/v1/goal-reminders',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer <CRON_SECRET>'
    ),
    body := '{}'::jsonb
  );
  $$
);
