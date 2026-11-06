// "turn off reminder emails" link + List-Unsubscribe one-click target. the
// link carries the user id and an HMAC of it (../_shared/unsubscribe.ts), so
// no login is needed and nobody can opt out someone else. records a row in
// reminder_opt_outs; goal-reminders skips those users. a signed-in user turns
// reminders back on by deleting their row.
//
// GET = link clicked in the email; POST = mail client one-click (RFC 8058).
// replies in plain text: on the default *.supabase.co domain, GET responses
// served as text/html get rewritten to text/plain anyway.
//
// secrets: UNSUBSCRIBE_SECRET (same as goal-reminders). deploy with
// --no-verify-jwt: email links carry no supabase session
import { createClient } from "jsr:@supabase/supabase-js@2";
import { verifyUserId } from "../_shared/unsubscribe.ts";

const env = (k: string) => Deno.env.get(k) ?? "";

const reply = (body: string, status = 200) =>
  new Response(body, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });

Deno.serve(async (req) => {
  if (req.method !== "GET" && req.method !== "POST") return reply("method not allowed", 405);
  if (!env("UNSUBSCRIBE_SECRET")) return reply("unsubscribe isn't set up yet", 500);

  const params = new URL(req.url).searchParams;
  const userId = params.get("u") ?? "";
  const sig = params.get("s") ?? "";
  if (!userId || !sig || !(await verifyUserId(env("UNSUBSCRIBE_SECRET"), userId, sig))) {
    return reply("This unsubscribe link isn't valid. Try the link from your latest email.", 400);
  }

  const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));
  const { error } = await db
    .from("reminder_opt_outs")
    .upsert({ user_id: userId }, { onConflict: "user_id", ignoreDuplicates: true });
  // 23503: foreign key, the account was deleted; nothing left to email
  if (error && error.code !== "23503") {
    return reply("Something went wrong turning reminders off. Please try again in a bit.", 500);
  }

  return reply(
    "Goal reminder emails are off for your unstuckme account.\n\n" +
      "You won't get any more of them. To turn them back on, sign in and use " +
      "the goal reminder emails switch in Settings.",
  );
});
