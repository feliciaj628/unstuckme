// signed "turn off reminder emails" links: HMAC-SHA256 over the user id with
// the UNSUBSCRIBE_SECRET function secret, so a link only works for the
// account it was sent to. used by goal-reminders (makes links) and
// reminders-unsubscribe (checks them)

const encoder = new TextEncoder();

export async function signUserId(secret: string, userId: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(`unsubscribe:${userId}`));
  // base64url: safe in a query string without escaping
  return btoa(String.fromCharCode(...new Uint8Array(sig)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

// constant-time compare, so response timing doesn't leak the signature
export async function verifyUserId(secret: string, userId: string, sig: string): Promise<boolean> {
  const expected = await signUserId(secret, userId);
  if (sig.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0;
}

export async function unsubscribeUrl(
  supabaseUrl: string,
  secret: string,
  userId: string,
): Promise<string> {
  const params = new URLSearchParams({ u: userId, s: await signUserId(secret, userId) });
  return `${supabaseUrl.replace(/\/$/, "")}/functions/v1/reminders-unsubscribe?${params}`;
}
