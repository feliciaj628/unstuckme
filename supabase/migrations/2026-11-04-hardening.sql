-- Run in Supabase dashboard → SQL Editor. Safe to re-run.
-- 1. sanity limits on what the app stores (lengths, json sizes, reminder window)
-- 2. reminder_opt_outs: the "turn off reminder emails" link in goal emails
-- (Also folded into ../schema.sql for fresh setups.)
--
-- constraints are added `not valid`: postgres checks every new or updated row
-- but skips rows already in the table, so an old oversized row can't block
-- this migration. such a row fails its next save until it's trimmed. to find
-- them, run e.g.
--   select id, user_id from public.tasks where pg_column_size(log) > 262144;
-- once none are left, `alter table … validate constraint …` makes it full.

-- ---- limits ----------------------------------------------------------------
-- drop + add keeps this re-runnable (postgres has no add constraint if not exists)

alter table public.tasks drop constraint if exists tasks_text_len;
alter table public.tasks add constraint tasks_text_len
  check (char_length(text) <= 2000) not valid;
alter table public.tasks drop constraint if exists tasks_description_len;
alter table public.tasks add constraint tasks_description_len
  check (char_length(description) <= 20000) not valid;
alter table public.tasks drop constraint if exists tasks_labels_len;
alter table public.tasks add constraint tasks_labels_len
  check (
    char_length(category) <= 100 and char_length(difficulty) <= 100
    and char_length(priority) <= 100 and char_length(time_estimate) <= 100
  ) not valid;
-- jsonb: 256 KB each
alter table public.tasks drop constraint if exists tasks_subtasks_size;
alter table public.tasks add constraint tasks_subtasks_size
  check (pg_column_size(subtasks) <= 262144) not valid;
alter table public.tasks drop constraint if exists tasks_log_size;
alter table public.tasks add constraint tasks_log_size
  check (pg_column_size(log) <= 262144) not valid;

alter table public.projects drop constraint if exists projects_name_len;
alter table public.projects add constraint projects_name_len
  check (char_length(name) <= 200) not valid;
alter table public.projects drop constraint if exists projects_color_len;
alter table public.projects add constraint projects_color_len
  check (char_length(color) <= 32) not valid;
alter table public.projects drop constraint if exists projects_tasks_size;
alter table public.projects add constraint projects_tasks_size
  check (pg_column_size(tasks) <= 262144) not valid;
-- days before due_date that reminders start; the app offers 7 / 14 / 30 or none
alter table public.projects drop constraint if exists projects_remind_days_range;
alter table public.projects add constraint projects_remind_days_range
  check (remind_days between 0 and 365) not valid;

alter table public.user_settings drop constraint if exists user_settings_data_size;
alter table public.user_settings add constraint user_settings_data_size
  check (pg_column_size(data) <= 262144) not valid;

-- ---- reminder opt-outs -------------------------------------------------------
-- one row = no goal reminder emails for this user. inserted by the
-- reminders-unsubscribe edge function (signed link in each email); users can
-- read their own row and delete it to turn reminders back on

create table if not exists public.reminder_opt_outs (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.reminder_opt_outs enable row level security;

drop policy if exists "reminder_opt_outs: read own" on public.reminder_opt_outs;
create policy "reminder_opt_outs: read own" on public.reminder_opt_outs
  for select
  using (auth.uid() = user_id);

drop policy if exists "reminder_opt_outs: add own" on public.reminder_opt_outs;
create policy "reminder_opt_outs: add own" on public.reminder_opt_outs
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "reminder_opt_outs: delete own" on public.reminder_opt_outs;
create policy "reminder_opt_outs: delete own" on public.reminder_opt_outs
  for delete
  using (auth.uid() = user_id);

grant select, insert, delete on public.reminder_opt_outs to authenticated;
