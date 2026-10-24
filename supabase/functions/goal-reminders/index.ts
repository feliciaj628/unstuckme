// daily job (pg_cron → this function): emails each user about long-term goals
// whose reminder falls on today. one email per user, sent through Resend;
// goal_reminder_log keeps a rerun on the same day from sending twice.
//
// secrets (supabase secrets set): RESEND_API_KEY, CRON_SECRET, APP_URL,
// optional REMINDER_FROM. SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are
// provided by the platform. deploy with --no-verify-jwt: callers are checked
// against CRON_SECRET instead
import { createClient } from "jsr:@supabase/supabase-js@2";
import {
  buildEmail,
  daysBetween,
  type GoalProject,
  nextStepText,
  reminderDue,
} from "./schedule.ts";

const env = (k: string) => Deno.env.get(k) ?? "";

Deno.serve(async (req) => {
  if (!env("CRON_SECRET") || req.headers.get("Authorization") !== `Bearer ${env("CRON_SECRET")}`) {
    return new Response("unauthorized", { status: 401 });
  }

  const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));
  // the job runs once a day; UTC date is close enough for day-level reminders
  const today = new Date().toISOString().slice(0, 10);

  const { data: projects, error } = await db
    .from("projects")
    .select("id,user_id,name,tasks,due_date,remind_days")
    .not("due_date", "is", null)
    .not("remind_days", "is", null)
    .gte("due_date", today);
  if (error) return Response.json({ error: error.message }, { status: 500 });

  const { data: sentToday, error: logError } = await db
    .from("goal_reminder_log")
    .select("user_id,project_id")
    .eq("sent_on", today);
  if (logError) return Response.json({ error: logError.message }, { status: 500 });
  const already = new Set(sentToday.map((r) => `${r.user_id}:${r.project_id}`));

  const byUser = new Map<string, GoalProject[]>();
  for (const p of projects as GoalProject[]) {
    if (!reminderDue(p, today) || already.has(`${p.user_id}:${p.id}`)) continue;
    byUser.set(p.user_id, [...(byUser.get(p.user_id) ?? []), p]);
  }

  const appUrl = env("APP_URL");
  const from = env("REMINDER_FROM") || "unstuckme <onboarding@resend.dev>";
  const results: { user: string; goals: number; ok: boolean; error?: string }[] = [];

  for (const [userId, goals] of byUser) {
    const { data: u, error: userError } = await db.auth.admin.getUserById(userId);
    const to = u?.user?.email;
    if (userError || !to) {
      results.push({ user: userId, goals: goals.length, ok: false, error: "no email" });
      continue;
    }

    const email = buildEmail(
      goals.map((p) => ({
        name: p.name,
        left: daysBetween(today, p.due_date!),
        next: nextStepText(p),
      })),
      appUrl,
    );
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env("RESEND_API_KEY")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to, ...email }),
    });
    if (!res.ok) {
      results.push({ user: userId, goals: goals.length, ok: false, error: await res.text() });
      continue;
    }

    await db.from("goal_reminder_log").insert(
      goals.map((p) => ({ user_id: userId, project_id: p.id, sent_on: today })),
    );
    results.push({ user: userId, goals: goals.length, ok: true });
  }

  return Response.json({ date: today, sent: results });
});
