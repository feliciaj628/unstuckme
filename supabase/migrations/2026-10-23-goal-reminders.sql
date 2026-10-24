-- Run in Supabase dashboard → SQL Editor. Safe to re-run.
-- Long-term goals with a due date are projects; the app saves these columns
-- on every project, so project saving fails until this has run.
-- (Also folded into ../schema.sql for fresh setups.)

alter table public.projects add column if not exists due_date date;
alter table public.projects add column if not exists remind_days int;
alter table public.projects add column if not exists is_goal boolean not null default false;

-- one row per (project, day) a reminder email went out; written only by the
-- goal-reminders edge function (service role). no policies: users can't
-- read or write it
create table if not exists public.goal_reminder_log (
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id bigint not null,
  sent_on date not null,
  primary key (user_id, project_id, sent_on)
);

alter table public.goal_reminder_log enable row level security;
