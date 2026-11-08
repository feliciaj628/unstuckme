import { useSyncExternalStore } from "react";
import { createStore } from "./localStore";

// free-form notes per project (links, context, ideas). a synced
// localStorage key because the projects table has no column for them:
// { [projectId]: "text" }
export const PROJECT_NOTES_KEY = "projectNotes";

const store = createStore(PROJECT_NOTES_KEY, (raw) => {
  try {
    const saved = JSON.parse(raw);
    return saved && typeof saved === "object" && !Array.isArray(saved)
      ? saved
      : {};
  } catch {
    return {};
  }
});

const setNote = (projectId, text) => {
  const all = { ...store.read() };
  if (text) all[projectId] = text;
  else delete all[projectId];
  store.write(all);
};

// a deleted project's notes shouldn't linger
export const forgetProjectNotes = (projectId) => setNote(projectId, "");

// [text, setText] for one project's notes; empty clears them
export function useProjectNotes(projectId) {
  const all = useSyncExternalStore(store.subscribe, store.read);
  const text = typeof all[projectId] === "string" ? all[projectId] : "";
  return [text, (next) => setNote(projectId, next)];
}
