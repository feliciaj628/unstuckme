// deletes the signed-in caller's account. the browser calls it with
// supabase.functions.invoke("delete-account"), which sends the user's access
// token; we check it with auth.getUser, then delete that user with the
// service role. every user table references auth.users on delete cascade
// (tasks, projects, user_settings, goal_reminder_log, reminder_opt_outs), so
// their rows go with it.
//
// SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are provided by the platform.
// deploy with JWT verification on (the default)
import { createClient } from "jsr:@supabase/supabase-js@2";

const env = (k: string) => Deno.env.get(k) ?? "";

// any origin: the caller is identified by the bearer token, not cookies
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") {
    return Response.json({ error: "method not allowed" }, { status: 405, headers: cors });
  }

  const jwt = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!jwt) return Response.json({ error: "not signed in" }, { status: 401, headers: cors });

  const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));
  const { data, error } = await db.auth.getUser(jwt);
  if (error || !data.user) {
    return Response.json({ error: "not signed in" }, { status: 401, headers: cors });
  }

  const { error: deleteError } = await db.auth.admin.deleteUser(data.user.id);
  if (deleteError) {
    return Response.json({ error: deleteError.message }, { status: 500, headers: cors });
  }

  return Response.json({ ok: true }, { headers: cors });
});
