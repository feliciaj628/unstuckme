-- Run in Supabase dashboard → SQL Editor. Safe to re-run.
-- Persists fields the app already had but only kept in memory, so they were
-- lost on reload: a goal's "Move to…" date, and a project's pin + color.
-- The app saves these columns on every task/project, so saving fails until
-- this has run. (Also folded into ../schema.sql for fresh setups.)

alter table public.tasks add column if not exists deferred_until date;

alter table public.projects add column if not exists pinned boolean not null default false;
alter table public.projects add column if not exists color text;
