import { useSyncExternalStore } from "react";
import { createStore } from "./localStore";
import { newId } from "./ids";

// the Hub's long-term goals that aren't projects, in one synced localStorage
// list (settings sync mirrors it to the account; the goal-reminders email job
// reads it from there). two kinds:
// - ongoing ("drink more water"): { id, text, startedOn }
// - with a due date: { id, text, startedOn, dueDate, remindDays, steps }
//   steps: [{ id, text, done, todayId? }]; todayId links a step to its copy
//   in Today's goals, like a project task's (utils/projectLinks)
// a project can also be a long-term goal (isGoal); that's a project, not an
// item here. "Make it a project" moves an item over
export const LONG_GOALS_KEY = "longGoals";

const store = createStore(LONG_GOALS_KEY, (raw) => {
  try {
    const saved = JSON.parse(raw);
    if (Array.isArray(saved)) return saved.filter((g) => g && typeof g.text === "string");
  } catch {
    /* fall through */
  }
  return [];
});

export const readLongGoals = store.read;
export const writeLongGoals = store.write;
export const useLongGoalsAll = () => useSyncExternalStore(store.subscribe, store.read);

export const isDated = (g) => !!g.dueDate;

// the same { items, add, remove, update } API the Hub used before
export function useLongGoals() {
  const items = useLongGoalsAll();
  const add = (item) => store.write([...store.read(), { id: newId(), ...item }]);
  const remove = (id) => store.write(store.read().filter((g) => g.id !== id));
  const update = (id, changes) =>
    store.write(store.read().map((g) => (g.id === id ? { ...g, ...changes } : g)));
  return { items, add, remove, update };
}

// a dated goal in a project's shape, so the helpers, next step and auto add
// treat both alike: { id, name, dueDate, remindDays, tasks }
export const goalAsProject = (g) => ({
  id: g.id,
  name: g.text,
  dueDate: g.dueDate,
  remindDays: g.remindDays ?? null,
  tasks: g.steps || [],
});

// project-shaped changes back onto a goal (name → text, tasks → steps)
export function goalChanges(changes) {
  const { name, tasks, ...rest } = changes;
  return {
    ...rest,
    ...(name !== undefined ? { text: name } : {}),
    ...(tasks !== undefined ? { steps: tasks } : {}),
  };
}

// a step's Today copy was checked off or reopened: the step follows. returns
// the same array when nothing changed
export function syncGoalSteps(goals, tasks) {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  let changed = false;
  const next = goals.map((g) => {
    if (!g.steps?.some((s) => s.todayId && byId.has(s.todayId) && !!byId.get(s.todayId).done !== !!s.done))
      return g;
    changed = true;
    return {
      ...g,
      steps: g.steps.map((s) => {
        const t = s.todayId && byId.get(s.todayId);
        return t && !!t.done !== !!s.done ? { ...s, done: !!t.done } : s;
      }),
    };
  });
  return changed ? next : goals;
}
