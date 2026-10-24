# unstuckme

## Goal reminder emails

Long-term goals with a due date are projects with `due_date` / `remind_days`.
A daily Supabase Edge Function (`supabase/functions/goal-reminders`) emails each
user through Resend on the day their reminder window opens, then 7, 3 and 1
days before the due date. One email per user per day; `goal_reminder_log`
prevents repeats.

Set it up (database columns, Resend key, deploy, daily schedule) with:

```sh
bash scripts/setup-goal-reminders.sh
```

Run its first stage (the SQL migration) before deploying app code that saves
project due dates, or project saving fails.

# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
