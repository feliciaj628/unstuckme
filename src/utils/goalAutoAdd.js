import { useSyncExternalStore } from "react";
import { createStore } from "./localStore";
import { newId } from "./ids";
import { toTodayGoal } from "./projectToToday";
import { isInToday } from "./projectLinks";
import { formatDue, nextStep } from "./goalDates";

// "Auto add" for a long-term goal: puts work for it into Today's goals on its
// own, ahead of the due date. per project, in a synced localStorage key
// because the projects table has no column for it:
// { [projectId]: { mode, text, minutes, every, startDays, lastAdded, todayId } }
// - mode "step": a linked copy of the goal's next unfinished step
//   mode "session": a timed task, e.g. "Work on essay" for 30 min
// - every: days between adds (1, 2 or 7)
// - startDays: start this many days before the due date; null = right away
// - lastAdded: date key of the last add, so a copy deleted from Today stays
//   deleted until the next turn
// - todayId: the session task last added, so an unfinished one isn't doubled
export const GOAL_AUTO_ADD_KEY = "goalAutoAdd";

export const EVERY_OPTIONS = [
  { id: 1, label: "Every day" },
  { id: 2, label: "A few times a week" },
  { id: 7, label: "Once a week" },
];

export const START_OPTIONS = [
  { days: null, label: "Right away" },
  { days: 30, label: "1 month before" },
  { days: 14, label: "2 weeks before" },
  { days: 7, label: "1 week before" },
];

export const DEFAULT_SESSION_MINUTES = 30;

export const newAutoAdd = () => ({
  mode: "step",
  text: "",
  minutes: DEFAULT_SESSION_MINUTES,
  every: 1,
  startDays: 14,
});

export const sessionText = (cfg, project) =>
  cfg.text?.trim() || `Work on ${project.name}`;

const store = createStore(GOAL_AUTO_ADD_KEY, (raw) => {
  try {
    const saved = JSON.parse(raw);
    return saved && typeof saved === "object" && !Array.isArray(saved)
      ? saved
      : {};
  } catch {
    return {};
  }
});

export const readAutoAdd = store.read;
export const writeAutoAdd = store.write;

export const useAutoAddAll = () =>
  useSyncExternalStore(store.subscribe, store.read);

// [config or null, set]: set(null) turns it off
export function useAutoAdd(projectId) {
  const all = useAutoAddAll();
  const set = (cfg) => {
    const next = { ...store.read() };
    if (cfg) next[projectId] = cfg;
    else delete next[projectId];
    store.write(next);
  };
  return [all[projectId] || null, set];
}

// a deleted project's auto add shouldn't linger
export function forgetAutoAdd(projectId) {
  const all = store.read();
  if (!(projectId in all)) return;
  const next = { ...all };
  delete next[projectId];
  store.write(next);
}

const toUtc = (key) => {
  const [y, m, d] = key.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
const addDays = (key, n) => new Date(toUtc(key) + n * 86400000).toISOString().slice(0, 10);
const later = (a, b) => (a > b ? a : b);

// the day the next add is due (today or later), or null once the due date
// is past: the start window has opened and `every` days have passed since
// the last add
function nextAddKey(cfg, project, todayKey) {
  if (!project.dueDate) return null;
  let key = todayKey;
  if (cfg.startDays != null) key = later(key, addDays(project.dueDate, -cfg.startDays));
  if (cfg.lastAdded) key = later(key, addDays(cfg.lastAdded, cfg.every || 1));
  return key <= project.dueDate ? key : null;
}

const sessionWaiting = (cfg, tasks) =>
  !!cfg.todayId && tasks.some((t) => t.id === cfg.todayId && !t.done);

// one calm line for the goal card: what auto add will do next
export function autoAddStatus(cfg, project, tasks, todayKey) {
  if (!project.dueDate || project.dueDate < todayKey)
    return "The due date has passed, so nothing more gets added.";
  if (cfg.mode === "session") {
    if (sessionWaiting(cfg, tasks)) return "Your last session is waiting in Today's goals.";
  } else {
    const step = nextStep(project);
    if (!step)
      return project.tasks.length
        ? "All steps are done."
        : "No steps yet. Break it down first, or add a work session instead.";
    if (isInToday(step, tasks)) return "The next step is in Today's goals.";
  }
  const key = nextAddKey(cfg, project, todayKey);
  if (!key) return "Nothing more to add before the due date.";
  return key === todayKey ? "Adding to Today's goals now." : `Next one: ${formatDue(key)}.`;
}

// one pass for today: adds what's due to Today's goals. owners: projects and
// dated goals, both in a project's shape ({ id, name, dueDate, tasks }).
// returns { tasks, autoAdd, links } - the same tasks and autoAdd when nothing
// was added; links: Map ownerId -> { stepId, todayId } for steps that got a
// Today copy (see linkSteps)
export function autoAddToToday({ tasks, owners, autoAdd }, todayKey) {
  const added = [];
  const nextAuto = { ...autoAdd };
  const links = new Map();

  for (const p of owners) {
    const cfg = autoAdd[p.id];
    if (!cfg || nextAddKey(cfg, p, todayKey) !== todayKey) continue;

    const todayId = newId();
    if (cfg.mode === "session") {
      // the last session is still waiting in Today: no pile-up
      if (sessionWaiting(cfg, tasks)) continue;
      added.push({
        id: todayId,
        done: false,
        ...toTodayGoal({ text: sessionText(cfg, p), workMinutes: cfg.minutes || null }),
      });
      nextAuto[p.id] = { ...cfg, lastAdded: todayKey, todayId };
    } else {
      const step = nextStep(p);
      // nothing left, or the step is already in Today (linked, so checking
      // it off there finishes it here)
      if (!step || isInToday(step, tasks)) continue;
      added.push({ id: todayId, done: false, ...toTodayGoal(step) });
      links.set(p.id, { stepId: step.id, todayId });
      nextAuto[p.id] = { ...cfg, lastAdded: todayKey };
    }
  }

  if (!added.length) return { tasks, autoAdd, links };
  return { tasks: [...tasks, ...added], autoAdd: nextAuto, links };
}

// applies autoAddToToday's links to a list whose items keep their steps
// under `key` ("tasks" for projects, "steps" for goals). the same array when
// none of its items got a link
export function linkSteps(list, links, key) {
  if (!list.some((item) => links.has(item.id))) return list;
  return list.map((item) => {
    const link = links.get(item.id);
    if (!link) return item;
    return {
      ...item,
      [key]: item[key].map((s) =>
        s.id === link.stepId ? { ...s, todayId: link.todayId } : s,
      ),
    };
  });
}
