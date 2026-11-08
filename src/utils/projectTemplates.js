import { useSyncExternalStore } from "react";
import { createStore } from "./localStore";
import { newId } from "./ids";

// reusable project outlines: a project's sections and open tasks, saved
// under a name ("Essay": Research / Outline / Draft / Edit) and used to
// start new projects. a synced localStorage list:
// [{ id, name, sections: [..], tasks: [{ text, section, category, ..,
//   subtasks: [{ text }] }] }]
export const PROJECT_TEMPLATES_KEY = "projectTemplates";

const store = createStore(PROJECT_TEMPLATES_KEY, (raw) => {
  try {
    const saved = JSON.parse(raw);
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
});

// the fields a template keeps: what the task is, not its progress (done,
// rounds, links to Today, due dates are left behind)
const KEPT = [
  "text",
  "section",
  "category",
  "difficulty",
  "priority",
  "timeEstimate",
  "workMinutes",
  "description",
];
const pick = (t) =>
  Object.fromEntries(KEPT.filter((k) => t[k]).map((k) => [k, t[k]]));

export function useProjectTemplates() {
  const templates = useSyncExternalStore(store.subscribe, store.read);

  // saves (or, same name, replaces) a template from a project's open tasks
  const save = (name, project, sections) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const template = {
      id: newId(),
      name: trimmed,
      sections: [...sections],
      tasks: project.tasks
        .filter((t) => !t.done)
        .map((t) => ({
          ...pick(t),
          subtasks: (t.subtasks || []).map((s) => ({ text: s.text })),
        })),
    };
    store.write([...templates.filter((x) => x.name !== trimmed), template]);
  };
  const remove = (id) => store.write(templates.filter((t) => t.id !== id));

  return { templates, save, remove };
}

// a fresh project from a template: new ids, nothing done
export function projectFromTemplate(template, name) {
  return {
    id: newId(),
    name,
    tasks: template.tasks.map((t) => ({
      ...t,
      id: newId(),
      done: false,
      description: t.description || "",
      subtasks: (t.subtasks || []).map((s) => ({
        id: newId(),
        text: s.text,
        done: false,
      })),
    })),
  };
}
