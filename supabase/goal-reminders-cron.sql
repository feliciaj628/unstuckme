-- Run in Supabase dashboard → SQL Editor, AFTER deploying the goal-reminders
-- function (see scripts/setup-goal-reminders.sh). Calls it once a day at
-- 13:00 UTC (morning in the Americas). Replace the placeholder first:
--   <CRON_SECRET>  the same value you set with `supabase secrets set`
-- (the setup script writes a filled-in copy to goal-reminders-cron.sql.local)
-- The secret is kept in Supabase Vault (encrypted) and read when the job runs,
-- so it never appears in cron.job. Safe to re-run: it replaces the stored
-- secret and the existing schedule.

create extension if not exists pg_cron;
create extension if not exists pg_net;

do $$
declare
  existing uuid;
begin
  select id into existing from vault.secrets where name = 'goal_reminders_cron_secret';
  if existing is null then
    perform vault.create_secret('<CRON_SECRET>', 'goal_reminders_cron_secret');
  else
    perform vault.update_secret(existing, '<CRON_SECRET>');
  end if;
end $$;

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
      'Authorization', 'Bearer ' || (
        select decrypted_secret from vault.decrypted_secrets
        where name = 'goal_reminders_cron_secret'
      )
    ),
    body := '{}'::jsonb
  );
  $$
);
