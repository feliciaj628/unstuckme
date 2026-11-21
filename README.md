# unstuckme

A calm productivity app for getting unstuck: a daily hub, today's goals,
projects and long-term goals with deadlines, a brain dump, challenges, and
small games (bingo, a decision wheel) for picking what to do next. Themes,
fonts and calm options (reduced motion, no confetti) are in Settings.

Built with React 19, Vite 8, Tailwind 4 and Supabase (email + password login).
Signed-in users' tasks and projects are stored in Supabase tables; other
settings (Hub layout, favorites, progress, theme…) live in the browser and are
copied to one `user_settings` row per user so they follow the account.

## Setup

1. Create a Supabase project.
2. Create `.env.local` in the repo root (gitignored):
   - `VITE_SUPABASE_URL`: the project URL
   - `VITE_SUPABASE_ANON_KEY`: the publishable (anon) key
   - `VITE_SYNC_SETTINGS=1` (optional): sync settings under `npm run dev`
     too. Off by default: the dev server keeps its own settings, because the
     live site (older code) would reset ones it doesn't know yet and upload
     them over the dev server's. Tasks and projects sync either way.

   Without them the app still runs, but nothing is saved to an account.
3. In the Supabase SQL Editor run `supabase/schema.sql`. It creates every
   table with row-level security and already includes all migrations below,
   so a fresh project needs nothing else. It's safe to re-run.
4. Optional: goal reminder emails and account deletion need the edge
   functions (see below).

## Development

```sh
npm install
npm run dev      # dev server
npm run build    # production build into dist/
npm run preview  # serve the build locally
npm run lint     # eslint
```

## Database migrations

An existing database needs every file in `supabase/migrations/`, run in the
Supabase SQL Editor in this order, **before** deploying the app code that uses
them: the app saves every column on each write, so saving fails until the
columns exist. Each file is safe to re-run.

1. `2026-10-23-goal-reminders.sql`: long-term goal fields on projects
   (`due_date`, `remind_days`, `is_goal`) and `goal_reminder_log`.
2. `2026-11-03-defer-pin-color.sql`: persists a goal's "Move to…" date
   (`tasks.deferred_until`) and a project's pin + color (`projects.pinned`,
   `projects.color`). Before this they reset on every reload.
3. `2026-11-03-task-order.sql`: saves the dragged order of today's goals
   (`tasks.position`).
4. `2026-11-03-timed-tasks-and-rounds.sql`: timed tasks and stacked rounds
   (`tasks.work_minutes`, `tasks.log`).
5. `2026-11-04-hardening.sql`: length and size limits on saved text and JSON,
   a 0–365 range for `remind_days`, and `reminder_opt_outs` (the "turn off
   reminder emails" link). The limits apply to new and changed rows only, so
   an existing oversized row can't block the migration; such a row fails to
   save until it's trimmed.
6. `2026-11-04-service-role-grants.sql`: lets the edge functions (which use
   `service_role`) read projects and read/write `goal_reminder_log` and
   `reminder_opt_outs`. Without it they fail with "permission denied".
7. `2026-11-16-hub-goal-reminders.sql`: lets `goal-reminders` read
   `user_settings`, where the Hub's own dated goals live (they're no longer
   always projects). Run it before deploying that function.

## Edge functions

All in `supabase/functions/`:

- `goal-reminders`: daily job (pg_cron). Emails each user through Resend on
  the day their goal's reminder window opens, then 7, 3 and 1 days before the
  due date. Goals are projects with a due date, plus the Hub's own dated goals
  (`user_settings.data.longGoals`) with reminders on. One email per user per
  day; `goal_reminder_log` prevents repeats. Skips unconfirmed email
  addresses and users who opted out.
- `reminders-unsubscribe`: target of the signed "turn off reminder emails"
  link and the `List-Unsubscribe` header in each email. Records the opt-out in
  `reminder_opt_outs`; users turn reminders back on from Settings.
- `delete-account`: deletes the signed-in caller's account; all their rows go
  with it (`on delete cascade`).

Set them up (migrations, Resend key, secrets, deploy, daily schedule) with:

```sh
bash scripts/setup-goal-reminders.sh
```

The script keeps function secrets in `supabase/.env.local` (gitignored):
`RESEND_API_KEY`, `APP_URL`, `CRON_SECRET`, `UNSUBSCRIBE_SECRET`, plus an
optional `REMINDER_FROM` you can add by hand. It uploads them with
`supabase secrets set --env-file`, deploys the three functions, and writes
`supabase/goal-reminders-cron.sql.local`. Running that file in the SQL Editor
stores the cron secret in Supabase Vault and schedules the daily call.
