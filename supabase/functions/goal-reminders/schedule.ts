// pure scheduling + email text for goal reminders; no Deno APIs, so it can be
// tested with any TS runtime. rules mirror src/utils/goalDates.js

export type GoalProject = {
  id: number;
  user_id: string;
  name: string;
  tasks: { text: string; done?: boolean }[] | null;
  due_date: string | null; // YYYY-MM-DD
  remind_days: number | null;
};

const toUtc = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};

export function daysBetween(fromKey: string, toKey: string): number {
  return Math.round((toUtc(toKey) - toUtc(fromKey)) / 86400000);
}

// a calm cadence inside the reminder window: the day it opens, then one week,
// three days and one day out. e.g. "2 weeks before" = 4 emails in total
const CHECKPOINTS = [7, 3, 1];

export function reminderDue(p: GoalProject, todayKey: string): boolean {
  if (!p.due_date || p.remind_days == null) return false;
  const left = daysBetween(todayKey, p.due_date);
  if (left < 0 || left > p.remind_days) return false;
  return left === p.remind_days || CHECKPOINTS.includes(left);
}

export function nextStepText(p: GoalProject): string | null {
  return (p.tasks || []).find((t) => !t.done)?.text ?? null;
}

// the Hub's own long-term goals (not projects) live in the user's synced
// settings: user_settings.data.longGoals, a JSON string (src/utils/
// longGoals.js). the ones with a due date and reminders on, as GoalProjects.
// anything malformed is skipped rather than failing the whole job
export function goalsFromSettings(
  userId: string,
  raw: string | null,
  todayKey: string,
): GoalProject[] {
  let list: unknown;
  try {
    list = JSON.parse(raw ?? "[]");
  } catch {
    return [];
  }
  if (!Array.isArray(list)) return [];
  const out: GoalProject[] = [];
  for (const g of list) {
    if (!g || typeof g !== "object") continue;
    const { id, text, dueDate, remindDays, steps } = g as Record<string, unknown>;
    if (typeof id !== "number" || typeof text !== "string") continue;
    if (typeof dueDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) continue;
    if (typeof remindDays !== "number" || dueDate < todayKey) continue;
    out.push({
      id,
      user_id: userId,
      name: text,
      tasks: Array.isArray(steps)
        ? steps.filter((s) => s && typeof s.text === "string").map((s) => ({ text: s.text, done: !!s.done }))
        : [],
      due_date: dueDate,
      remind_days: remindDays,
    });
  }
  return out;
}

const leftLabel = (left: number) =>
  left === 1 ? "due tomorrow" : left === 0 ? "due today" : `${left} days left`;

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );

// one email per person, covering every goal that's due a reminder today.
// unsubscribeUrl: signed link that turns these emails off
export function buildEmail(
  goals: { name: string; left: number; next: string | null }[],
  appUrl: string,
  unsubscribeUrl: string,
) {
  const hubUrl = `${appUrl.replace(/\/$/, "")}/hub`;
  const subject =
    goals.length === 1
      ? `${goals[0].name}: ${leftLabel(goals[0].left)}`
      : `${goals.length} goals coming up`;

  const lines = goals.map(
    (g) =>
      `• ${g.name} (${leftLabel(g.left)})` +
      (g.next ? `\n  Next small step: ${g.next}` : "\n  Next small step: break it into steps"),
  );
  const text = [
    "A gentle nudge from unstuckme.",
    "",
    ...lines,
    "",
    "One small step today is plenty.",
    hubUrl,
    "",
    `Turn off these reminder emails: ${unsubscribeUrl}`,
  ].join("\n");

  const items = goals
    .map(
      (g) =>
        `<li style="margin:0 0 12px"><strong>${escapeHtml(g.name)}</strong> ` +
        `<span style="color:#667">(${leftLabel(g.left)})</span><br>` +
        `<span style="color:#445">Next small step: ${
          g.next ? escapeHtml(g.next) : "break it into steps"
        }</span></li>`,
    )
    .join("");
  const html =
    `<div style="font-family:system-ui,sans-serif;font-size:15px;color:#223;line-height:1.5">` +
    `<p>A gentle nudge from unstuckme.</p><ul style="padding-left:18px">${items}</ul>` +
    `<p>One small step today is plenty.</p>` +
    `<p><a href="${hubUrl}" style="color:#4e8cb8">Open my hub</a></p>` +
    `<p style="font-size:12px;color:#667">Don't want these? ` +
    `<a href="${escapeHtml(unsubscribeUrl)}" style="color:#667">Turn off reminder emails</a></p></div>`;

  return { subject, text, html };
}
