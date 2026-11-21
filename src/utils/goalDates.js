import { localDateKey } from "./dates";

// big long-term goals are projects with a due date (YYYY-MM-DD) and an
// optional reminder window (remindDays before it). the daily email job in
// supabase/functions/goal-reminders uses the same window rules

export const REMIND_OPTIONS = [
  { days: null, label: "No reminders" },
  { days: 7, label: "1 week before" },
  { days: 14, label: "2 weeks before" },
  { days: 30, label: "1 month before" },
];
export const DEFAULT_REMIND_DAYS = 14;

const toUtc = (key) => {
  const [y, m, d] = key.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};

// whole calendar days from today until dateKey (negative once it's passed)
export function daysUntil(dateKey, today = new Date()) {
  return Math.round((toUtc(dateKey) - toUtc(localDateKey(today))) / 86400000);
}

// inside the reminder window: due soon enough that the goal should speak up
export function isReminding(project, today = new Date()) {
  if (!project.dueDate || project.remindDays == null) return false;
  const left = daysUntil(project.dueDate, today);
  return left >= 0 && left <= project.remindDays;
}

// the days-before-due the reminder emails go out: the day the window opens,
// then one week, three days and one day out. mirrors CHECKPOINTS in
// supabase/functions/goal-reminders/schedule.ts
const REMIND_CHECKPOINTS = [7, 3, 1];
const reminderDays = (remindDays) =>
  [remindDays, ...REMIND_CHECKPOINTS.filter((d) => d < remindDays)];

const daysPhrase = (d) =>
  d === 1 ? "1 day" : d % 7 === 0 ? `${d / 7} week${d === 7 ? "" : "s"}` : d === 30 ? "1 month" : `${d} days`;

// "4 emails: 2 weeks, 1 week, 3 days and 1 day before it's due"
export function reminderCadence(remindDays) {
  const days = reminderDays(remindDays).map(daysPhrase);
  const list = days.length > 1 ? `${days.slice(0, -1).join(", ")} and ${days.at(-1)}` : days[0];
  return `${days.length} email${days.length === 1 ? "" : "s"}: ${list} before it's due`;
}

// first unfinished top-level task: the one step a reminder points at
export function nextStep(project) {
  return project.tasks.find((t) => !t.done) || null;
}

// calm countdown wording, no shouting
export function daysLeftLabel(left) {
  if (left > 1) return `${left} days left`;
  if (left === 1) return "Due tomorrow";
  if (left === 0) return "Due today";
  return "Due date passed";
}

export function formatDue(dateKey) {
  const d = new Date(`${dateKey}T12:00:00`);
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
}
