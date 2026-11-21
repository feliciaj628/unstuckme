// daily job (pg_cron → this function): emails each user about long-term goals
// whose reminder falls on today. one email per user, sent through Resend;
// goal_reminder_log keeps a rerun on the same day from sending twice.
// skips unconfirmed email addresses and users in reminder_opt_outs; every
// email carries a signed unsubscribe link (../_shared/unsubscribe.ts).
//
// secrets (supabase secrets set): RESEND_API_KEY, CRON_SECRET, APP_URL,
// UNSUBSCRIBE_SECRET, optional REMINDER_FROM. SUPABASE_URL /
// SUPABASE_SERVICE_ROLE_KEY are provided by the platform. deploy with
// --no-verify-jwt: callers are checked against CRON_SECRET instead
import { createClient } from "jsr:@supabase/supabase-js@2";
import {
  buildEmail,
  daysBetween,
  type GoalProject,
  goalsFromSettings,
  nextStepText,
  reminderDue,
} from "./schedule.ts";
import { unsubscribeUrl } from "../_shared/unsubscribe.ts";

const env = (k: string) => Deno.env.get(k) ?? "";

// the API returns at most 1000 rows per request, so read in pages
const PAGE = 1000;

async function fetchAll<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE) return rows;
  }
}

function sleep(ms: number): Promise<void> {
  const { promise, resolve } = Promise.withResolvers<void>();
  setTimeout(resolve, ms);
  return promise;
}

// Resend: retry rate limits (429) and server/network errors, 4 tries at most.
// the idempotency key makes a retry (or a rerun today) never send twice
async function sendEmail(payload: unknown, idempotencyKey: string): Promise<string | null> {
  let lastError = "";
  for (let attempt = 0; attempt < 4; attempt++) {
    if (attempt > 0) await sleep(Math.min(8000, 500 * 2 ** attempt));
    let res: Response;
    try {
      res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env("RESEND_API_KEY")}`,
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKey,
        },
        body: JSON.stringify(payload),
      });
    } catch (e) {
      lastError = e instanceof Error ? e.message : String(e);
      continue;
    }
    if (res.ok) return null;
    lastError = `${res.status} ${await res.text()}`;
    if (res.status !== 429 && res.status < 500) break;
  }
  return lastError;
}

Deno.serve(async (req) => {
  if (!env("CRON_SECRET") || req.headers.get("Authorization") !== `Bearer ${env("CRON_SECRET")}`) {
    return new Response("unauthorized", { status: 401 });
  }
  if (!env("UNSUBSCRIBE_SECRET")) {
    return Response.json({ error: "UNSUBSCRIBE_SECRET not set" }, { status: 500 });
  }

  const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));
  // the job runs once a day; UTC date is close enough for day-level reminders
  const today = new Date().toISOString().slice(0, 10);

  let projects: GoalProject[];
  let settings: { user_id: string; goals: string | null }[];
  let sentToday: { user_id: string; project_id: number }[];
  let optedOut: { user_id: string }[];
  try {
    [projects, settings, sentToday, optedOut] = await Promise.all([
      fetchAll<GoalProject>((from, to) =>
        db
          .from("projects")
          .select("id,user_id,name,tasks,due_date,remind_days")
          .not("due_date", "is", null)
          .not("remind_days", "is", null)
          .gte("due_date", today)
          .order("user_id")
          .order("id")
          .range(from, to)
      ),
      // the Hub's own dated goals (not projects), from synced settings
      fetchAll<{ user_id: string; goals: string | null }>((from, to) =>
        db
          .from("user_settings")
          .select("user_id,goals:data->>longGoals")
          .order("user_id")
          .range(from, to)
      ),
      fetchAll<{ user_id: string; project_id: number }>((from, to) =>
        db
          .from("goal_reminder_log")
          .select("user_id,project_id")
          .eq("sent_on", today)
          .order("user_id")
          .order("project_id")
          .range(from, to)
      ),
      fetchAll<{ user_id: string }>((from, to) =>
        db.from("reminder_opt_outs").select("user_id").order("user_id").range(from, to)
      ),
    ]);
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
  const already = new Set(sentToday.map((r) => `${r.user_id}:${r.project_id}`));
  // goal ids share goal_reminder_log.project_id with project ids: both come
  // from the app's newId(), so they don't collide
  projects = projects.concat(settings.flatMap((s) => goalsFromSettings(s.user_id, s.goals, today)));
  const off = new Set(optedOut.map((r) => r.user_id));

  const byUser = new Map<string, GoalProject[]>();
  for (const p of projects) {
    if (off.has(p.user_id) || !reminderDue(p, today) || already.has(`${p.user_id}:${p.id}`)) continue;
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
    // an unconfirmed address may not belong to this user
    if (!u?.user?.email_confirmed_at) {
      results.push({ user: userId, goals: goals.length, ok: false, error: "email not confirmed" });
      continue;
    }

    const unsubscribe = await unsubscribeUrl(env("SUPABASE_URL"), env("UNSUBSCRIBE_SECRET"), userId);
    const email = buildEmail(
      goals.map((p) => ({
        name: p.name,
        left: daysBetween(today, p.due_date!),
        next: nextStepText(p),
      })),
      appUrl,
      unsubscribe,
    );
    const sendError = await sendEmail(
      {
        from,
        to,
        ...email,
        headers: {
          "List-Unsubscribe": `<${unsubscribe}>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
      },
      `goal-reminders/${today}/${userId}`,
    );
    if (sendError) {
      results.push({ user: userId, goals: goals.length, ok: false, error: sendError });
      continue;
    }

    // only logged after a send went through; ignoreDuplicates covers an
    // overlapping run that logged the same goal first
    const { error: insertError } = await db.from("goal_reminder_log").upsert(
      goals.map((p) => ({ user_id: userId, project_id: p.id, sent_on: today })),
      { onConflict: "user_id,project_id,sent_on", ignoreDuplicates: true },
    );
    results.push(
      insertError
        ? { user: userId, goals: goals.length, ok: false, error: `sent, not logged: ${insertError.message}` }
        : { user: userId, goals: goals.length, ok: true },
    );
  }

  return Response.json({ date: today, sent: results });
});
