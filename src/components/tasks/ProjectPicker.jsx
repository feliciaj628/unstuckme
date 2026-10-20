import { useState } from "react";
import Popover from "../ui/Popover";
import { toTodayGoal } from "../../utils/projectToToday";

// 📁 beside the goal input: browse projects and add an unfinished task or
// subtask to today in one click. Stays open so several can be picked in a row.
export default function ProjectPicker({ projects, onAdd }) {
  const [query, setQuery] = useState("");
  // keys added while this popover session is open - feedback only
  const [added, setAdded] = useState(() => new Set());

  const q = query.trim().toLowerCase();
  const matches = (text) => !q || text.toLowerCase().includes(q);

  const groups = projects
    .map((p) => ({
      project: p,
      tasks: p.tasks
        .filter((t) => !t.done)
        .map((t) => ({
          task: t,
          subtasks: (t.subtasks || []).filter((s) => !s.done && matches(s.text)),
        }))
        .filter(({ task, subtasks }) => matches(task.text) || subtasks.length > 0),
    }))
    .filter((g) => g.tasks.length > 0 || (q && matches(g.project.name)));

  const add = (key, item, parent) => {
    onAdd(toTodayGoal(item, parent));
    setAdded((prev) => new Set(prev).add(key));
  };

  const itemCls = (key) =>
    `flex-1 text-left truncate cursor-pointer rounded px-2 py-1 hover:pill ${
      added.has(key) ? "text-soft" : ""
    }`;

  return (
    <Popover
      align="right"
      panelClassName="w-72"
      button={({ toggle, open }) => {
        // a fresh session each time it opens (same pattern as RowMenu)
        if (!open && (added.size || query)) {
          setAdded(new Set());
          setQuery("");
        }
        return (
          <button
            type="button"
            onClick={toggle}
            title="Add from a project"
            aria-label="Add a goal from a project"
            className="pill pill-hover text-soft px-2.5 py-1.5 rounded text-sm cursor-pointer"
          >
            📁
          </button>
        );
      }}
    >
      {() => (
        <div className="flex flex-col gap-2">
          <p className="text-xs font-semibold text-faint uppercase">
            Add from a project
          </p>
          {projects.length === 0 ? (
            <p className="text-sm text-soft italic">No projects yet.</p>
          ) : (
            <>
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search tasks…"
                className="field px-2 py-1 text-sm"
              />
              {groups.length === 0 ? (
                <p className="text-sm text-soft italic">
                  {q ? "Nothing matches." : "Every project task is done."}
                </p>
              ) : (
                <div className="flex flex-col gap-2 max-h-80 overflow-y-auto">
                  {groups.map(({ project, tasks }) => (
                    <div key={project.id} className="flex flex-col">
                      <p className="text-xs font-semibold text-soft px-2 truncate">
                        {project.name}
                      </p>
                      {tasks.length === 0 && (
                        <p className="text-xs text-faint italic px-2">
                          No open tasks.
                        </p>
                      )}
                      {tasks.map(({ task, subtasks }) => {
                        const taskKey = `${project.id}:${task.id}`;
                        return (
                          <div key={task.id} className="flex flex-col">
                            <button
                              type="button"
                              className={itemCls(taskKey)}
                              title="Add to today"
                              onClick={() => add(taskKey, task)}
                            >
                              {added.has(taskKey) ? "✓ " : "+ "}
                              {task.text}
                            </button>
                            {subtasks.map((sub) => {
                              const subKey = `${taskKey}:${sub.id}`;
                              return (
                                <button
                                  key={sub.id}
                                  type="button"
                                  className={`${itemCls(subKey)} pl-6 text-sm`}
                                  title={`Add to today (subtask of ${task.text})`}
                                  onClick={() => add(subKey, sub, task)}
                                >
                                  {added.has(subKey) ? "✓ " : "↳ "}
                                  {sub.text}
                                </button>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </Popover>
  );
}
