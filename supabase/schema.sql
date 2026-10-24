-- Run in Supabase dashboard → SQL Editor
-- Creates the tasks table; rows are per-user, enforced by RLS.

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

alter table public.tasks enable row level security;

-- every user can only see and modify their own rows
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

-- ---- settings -------------------------------------------------------------
-- one row per user: a snapshot of the app's browser-saved settings (Hub
-- layout, favorites, progress, theme…), so they follow the account

create table if not exists public.user_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

alter table public.user_settings enable row level security;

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
