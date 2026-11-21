-- Run in Supabase dashboard → SQL Editor. Safe to re-run.
-- Creates the tables; rows are per-user, enforced by RLS.

create table if not exists public.tasks (
  id bigint not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  text text not null,
  category text,
  difficulty text,
  priority text,
  time_estimate text,
  description text,
  done boolean not null default false,
  started boolean not null default false,
  subtasks jsonb not null default '[]',
  completed_at timestamptz,
  started_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- "→ Move to…" on a today goal: hidden from Today until this local date
alter table public.tasks add column if not exists deferred_until date;

-- timed tasks ("work for 15 min") and the completion log: one entry per
-- round done ({ id, at, minutes }), so stacked/timed rounds each count
alter table public.tasks add column if not exists work_minutes int;
alter table public.tasks add column if not exists log jsonb not null default '[]';

-- today's goals in the order the user dragged them (index in the list)
alter table public.tasks add column if not exists position int not null default 0;

alter table public.tasks enable row level security;

-- every user can only see and modify their own rows
drop policy if exists "tasks: own rows" on public.tasks;
create policy "tasks: own rows" on public.tasks
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- the dashboard editor doesn't auto-grant; the client uses the authenticated role
grant select, insert, update, delete on public.tasks to authenticated;

-- ---- projects -------------------------------------------------------------

create table if not exists public.projects (
  id bigint not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  tasks jsonb not null default '[]',
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.projects enable row level security;

drop policy if exists "projects: own rows" on public.projects;
create policy "projects: own rows" on public.projects
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update, delete on public.projects to authenticated;

-- long-term goals with a deadline are projects with a due date. remind_days:
-- how many days before due_date reminder emails start (null = none)
alter table public.projects add column if not exists due_date date;
alter table public.projects add column if not exists remind_days int;
alter table public.projects add column if not exists is_goal boolean not null default false;

-- Projects page sidebar: pin to top + accent color dot
alter table public.projects add column if not exists pinned boolean not null default false;
alter table public.projects add column if not exists color text;

-- ---- settings -------------------------------------------------------------
-- one row per user: a snapshot of the app's browser-saved settings (Hub
-- layout, favorites, progress, theme…), so they follow the account

create table if not exists public.user_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

alter table public.user_settings enable row level security;

drop policy if exists "user_settings: own row" on public.user_settings;
create policy "user_settings: own row" on public.user_settings
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update, delete on public.user_settings to authenticated;

-- ---- goal reminder emails ---------------------------------------------------
-- one row per (project, day) an email went out, so the daily job never sends
-- the same reminder twice. written only by the goal-reminders edge function
-- (service role); users can't read or write it

create table if not exists public.goal_reminder_log (
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id bigint not null,
  sent_on date not null,
  primary key (user_id, project_id, sent_on)
);

alter table public.goal_reminder_log enable row level security;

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

-- edge functions (goal-reminders, reminders-unsubscribe) use service_role,
-- which isn't auto-granted either
grant select on public.projects to service_role;
grant select, insert, update on public.goal_reminder_log to service_role;
grant select, insert, update on public.reminder_opt_outs to service_role;
-- goal-reminders also reads the Hub's own dated goals from synced settings
grant select on public.user_settings to service_role;

-- ---- limits -----------------------------------------------------------------
-- same as migrations/2026-11-04-hardening.sql. `not valid`: checks new and
-- updated rows only, so re-running on a database with old oversized rows
-- doesn't fail. drop + add keeps it re-runnable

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
