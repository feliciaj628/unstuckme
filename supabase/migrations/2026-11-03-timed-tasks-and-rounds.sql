-- Run in Supabase dashboard → SQL Editor. Safe to re-run.
-- Timed tasks ("work for 15 min") and stacked rounds ("Drink water ×3"):
-- the app saves these columns on every task, so task saving fails until
-- this has run. (Also folded into ../schema.sql for fresh setups.)

alter table public.tasks add column if not exists work_minutes int;

-- one entry per round done: { id, at, minutes }
alter table public.tasks add column if not exists log jsonb not null default '[]';
