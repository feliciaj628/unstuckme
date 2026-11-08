import { useSyncExternalStore } from "react";
import { createStore } from "./localStore";

// each project's own task sections ("Research", "Writing"), separate from
// the app-wide categories. a task's section is saved on the task itself
// (task.section, inside the project's tasks json); this list keeps each
// project's section names in order, including empty ones. it's a synced
// localStorage key because the projects table has no column for it:
// { [projectId]: ["Research", "Writing"] }
export const PROJECT_SECTIONS_KEY = "projectSections";

// drop-zone id for a section's group of tasks ("sec:" alone: no section);
// a project's one DndContext (ProjectDetail) moves tasks between groups
export const groupId = (section) => `sec:${section || ""}`;

const parseMap = (raw) => {
  try {
    const saved = JSON.parse(raw);
    return saved && typeof saved === "object" && !Array.isArray(saved)
      ? saved
      : {};
  } catch {
    return {};
  }
};
const store = createStore(PROJECT_SECTIONS_KEY, parseMap);
// folded (collapsed) sections, same shape: { [projectId]: ["Research"] }
export const FOLDED_SECTIONS_KEY = "projectSectionsFolded";
const foldedStore = createStore(FOLDED_SECTIONS_KEY, parseMap);

const listSetter = (s) => (projectId, names) => {
  const all = { ...s.read() };
  if (names.length) all[projectId] = names;
  else delete all[projectId];
  s.write(all);
};
// a project's section names, in order (templates use it for new projects)
export const setProjectSections = listSetter(store);
const setFor = setProjectSections;
const setFoldedFor = listSetter(foldedStore);

// a deleted project's sections shouldn't linger
export const forgetProjectSections = (projectId) => {
  setFor(projectId, []);
  setFoldedFor(projectId, []);
};

// a project's sections: its saved list, plus any a task still names that
// the list lost (e.g. synced from another device first), so no task ever
// ends up in a section that isn't shown
function sectionsFrom(all, projectId, tasks) {
  const saved = Array.isArray(all[projectId]) ? all[projectId] : [];
  const sections = [...saved];
  for (const t of tasks) {
    if (t.section && !sections.includes(t.section)) sections.push(t.section);
  }
  return sections;
}
// outside a component (e.g. saving a template from the sidebar)
export const sectionsOf = (projectId, tasks) =>
  sectionsFrom(store.read(), projectId, tasks);

export function useProjectSections(projectId, tasks) {
  const all = useSyncExternalStore(store.subscribe, store.read);
  const allFolded = useSyncExternalStore(
    foldedStore.subscribe,
    foldedStore.read,
  );
  const folded = Array.isArray(allFolded[projectId])
    ? allFolded[projectId]
    : [];
  const sections = sectionsFrom(all, projectId, tasks);

  // false when the name is empty or taken
  const add = (name) => {
    const trimmed = name.trim();
    if (!trimmed || sections.includes(trimmed)) return false;
    setFor(projectId, [...sections, trimmed]);
    return true;
  };
  const rename = (oldName, newName) => {
    const trimmed = newName.trim();
    if (!trimmed || (trimmed !== oldName && sections.includes(trimmed))) {
      return false;
    }
    setFor(
      projectId,
      sections.map((s) => (s === oldName ? trimmed : s)),
    );
    setFoldedFor(
      projectId,
      folded.map((s) => (s === oldName ? trimmed : s)),
    );
    return true;
  };
  const remove = (name) => {
    setFor(
      projectId,
      sections.filter((s) => s !== name),
    );
    setFoldedFor(
      projectId,
      folded.filter((s) => s !== name),
    );
  };
  const isFolded = (name) => folded.includes(name);
  const toggleFold = (name) =>
    setFoldedFor(
      projectId,
      isFolded(name) ? folded.filter((s) => s !== name) : [...folded, name],
    );

  return { sections, add, rename, remove, isFolded, toggleFold };
}
