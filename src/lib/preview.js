// pages still in testing (Unstuck beta, Get Started v2) show only for the
// accounts listed in VITE_PREVIEW_EMAILS (comma-separated). this hides them,
// it doesn't secure them: the code still ships in the bundle
const PREVIEW_EMAILS = new Set(
  (import.meta.env.VITE_PREVIEW_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
);

export const isPreviewUser = (user) =>
  !!user?.email && PREVIEW_EMAILS.has(user.email.toLowerCase());
