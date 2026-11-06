-- Run in Supabase dashboard → SQL Editor. Safe to re-run.
-- Today's goals can be dragged into order; the app saves each goal's index in
-- the list here and loads them back by it. The app saves this column on every
-- task, so task saving fails until this has run.
-- (Also folded into ../schema.sql for fresh setups.)

alter table public.tasks add column if not exists position int not null default 0;
