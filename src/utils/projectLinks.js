import { createContext, useContext } from "react";
import { newId } from "./ids";
import { toTodayGoal } from "./projectToToday";

// Linking a project task (or subtask) to its copy in Today's goals.
// The project item keeps `todayId`, the id of its Today copy: project tasks
// live as JSON inside the project row, so the link needs no db column.
// syncLinkedDone keeps the two `done` states mirrored (see App.jsx); the
// mirrored side never logs its own completion, so the win counts once.

// adds a Today copy of a project item and links it. parent: the item's
// parent task when the item is a subtask
export function addProjectItemToToday(
  { projects, setProjects, tasks, setTasks },
  projectId,
  item,
  parent,
) {
  if (isInToday(item, tasks)) return;
  const todayId = newId();
  setTasks([
    ...tasks,
    { id: todayId, done: false, ...toTodayGoal(item, parent) },
  ]);
  setProjects(
    projects.map((p) =>
      p.id !== projectId
        ? p
        : {
            ...p,
            tasks: p.tasks.map((t) => {
              if (!parent) return t.id === item.id ? { ...t, todayId } : t;
              if (t.id !== parent.id) return t;
              return {
                ...t,
                subtasks: t.subtasks.map((s) =>
                  s.id === item.id ? { ...s, todayId } : s,
                ),
              };
            }),
          },
    ),
  );
}

// the item has a Today copy that still exists
export const isInToday = (item, tasks) =>
  !!item?.todayId && tasks.some((t) => t.id === item.todayId);

// project tasks due today (or overdue: the app may not have been opened on
// the day) get a linked copy in Today on their own. `autoTodayFor` records
// the due date it was sent for, so a copy the user deletes stays deleted
// until the due date changes. returns { tasks, projects } - the same arrays
// when nothing was due
export function addDueToToday({ tasks, projects }, todayKey) {
  const added = [];
  let changed = false;
  const nextProjects = projects.map((p) => {
    if (!p.tasks?.some((t) => isDueUnsent(t, todayKey))) return p;
    changed = true;
    return {
      ...p,
      tasks: p.tasks.map((t) => {
        if (!isDueUnsent(t, todayKey)) return t;
        if (isInToday(t, tasks)) return { ...t, autoTodayFor: t.due };
        const todayId = newId();
        added.push({ id: todayId, done: false, ...toTodayGoal(t) });
        return { ...t, todayId, autoTodayFor: t.due };
      }),
    };
  });
  if (!changed) return { tasks, projects };
  return {
    tasks: added.length ? [...tasks, ...added] : tasks,
    projects: nextProjects,
  };
}

const isDueUnsent = (t, todayKey) =>
  !!t.due && !t.done && t.due <= todayKey && t.autoTodayFor !== t.due;

// every linked project item: { project, task, subtask?, item }
function linkedItems(projects) {
  const out = [];
  for (const project of projects) {
    for (const task of project.tasks || []) {
      if (task.todayId) out.push({ project, task, item: task });
      for (const sub of task.subtasks || [])
        if (sub.todayId) out.push({ project, task, subtask: sub, item: sub });
    }
  }
  return out;
}

// todayId -> { name, color } of the project it came from (Today badge)
export function todayLinkMap(projects) {
  const map = new Map();
  for (const { project, item } of linkedItems(projects))
    map.set(item.todayId, { name: project.name, color: project.color });
  return map;
}

// a done/undone mirror: done keeps the source's time, undone clears it.
// no log entries: the round was already counted on the side that changed
const mirrored = (done, at) =>
  done
    ? { done: true, completedAt: at || new Date().toISOString(), log: [] }
    : { done: false, completedAt: undefined, log: [] };

// one side of a link flipped done between `prev` and `next` state: copy it
// to the other side. returns { tasks, projects } - the same arrays when
// nothing needed mirroring. a pair that disagrees without either side
// having just changed (e.g. a fresh load) is left alone
export function syncLinkedDone(prev, next) {
  let tasks = next.tasks;
  let projects = next.projects;
  const todayNow = new Map(tasks.map((t) => [t.id, t]));
  const todayPrev = new Map(prev.tasks.map((t) => [t.id, t]));
  const prevItem = (projectId, taskId, subtaskId) => {
    const t = prev.projects
      .find((p) => p.id === projectId)
      ?.tasks?.find((x) => x.id === taskId);
    return subtaskId ? t?.subtasks?.find((s) => s.id === subtaskId) : t;
  };

  for (const { project, task, subtask, item } of linkedItems(next.projects)) {
    const today = todayNow.get(item.todayId);
    if (!today || !!today.done === !!item.done) continue;
    const before = todayPrev.get(item.todayId);
    const itemBefore = prevItem(project.id, task.id, subtask?.id);

    if (before && !!before.done !== !!today.done) {
      // Today changed: mirror onto the project item
      const patch = subtask
        ? { done: !!today.done }
        : mirrored(today.done, today.completedAt);
      projects = projects.map((p) =>
        p.id !== project.id
          ? p
          : {
              ...p,
              tasks: p.tasks.map((t) => {
                if (t.id !== task.id) return t;
                if (!subtask) return { ...t, ...patch };
                return {
                  ...t,
                  subtasks: t.subtasks.map((s) =>
                    s.id === subtask.id ? { ...s, ...patch } : s,
                  ),
                };
              }),
            },
      );
    } else if (itemBefore && !!itemBefore.done !== !!item.done) {
      // the project item changed: mirror onto its Today copy
      const at = subtask ? undefined : item.completedAt;
      tasks = tasks.map((t) =>
        t.id === item.todayId ? { ...t, ...mirrored(item.done, at) } : t,
      );
    }
  }
  return { tasks, projects };
}

// Hub: todayId -> project, for the "📁 Project" badge on Today rows
export const ProjectLinksContext = createContext(new Map());
export const useProjectLink = (taskId) =>
  useContext(ProjectLinksContext).get(taskId);
