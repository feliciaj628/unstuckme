import { useState } from "react";
import Popover from "../ui/Popover";

// 📁 beside the goal input: browse projects and add an unfinished task or
// subtask to today in one click. Stays open so several can be picked in a
// row. onAdd(project, item, parent) adds a linked copy (utils/projectLinks);
// inTodayOf(item) marks items already in Today with ✓ (they can't be added
// twice)
export default function ProjectPicker({ projects, onAdd, inTodayOf }) {
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const matches = (text) => !q || text.toLowerCase().includes(q);

  const groups = projects
    .map((p) => ({
      project: p,
      tasks: p.tasks
        .filter((t) => !t.done)
        .map((t) => ({
          task: t,
          subtasks: (t.subtasks || []).filter(
            (s) => !s.done && matches(s.text),
          ),
        }))
        .filter(
          ({ task, subtasks }) => matches(task.text) || subtasks.length > 0,
        ),
    }))
    .filter((g) => g.tasks.length > 0 || (q && matches(g.project.name)));

  const add = (project, item, parent) => {
    if (!inTodayOf?.(item)) onAdd(project, item, parent);
  };

  const itemCls = (item) =>
    `flex-1 text-left truncate rounded px-2 py-1 ${
      inTodayOf?.(item)
        ? "text-soft cursor-default"
        : "cursor-pointer hover:pill"
    }`;

  return (
    <Popover
      align="right"
      panelClassName="w-72"
      button={({ toggle, open }) => {
        // a fresh search each time it opens (same pattern as RowMenu)
        if (!open && query) setQuery("");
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
                      {tasks.map(({ task, subtasks }) => (
                        <div key={task.id} className="flex flex-col">
                          <button
                            type="button"
                            className={itemCls(task)}
                            title={
                              inTodayOf?.(task)
                                ? "Already in Today"
                                : "Add to today"
                            }
                            onClick={() => add(project, task)}
                          >
                            {inTodayOf?.(task) ? "✓ " : "+ "}
                            {task.text}
                          </button>
                          {subtasks.map((sub) => (
                            <button
                              key={sub.id}
                              type="button"
                              className={`${itemCls(sub)} pl-6 text-sm`}
                              title={
                                inTodayOf?.(sub)
                                  ? "Already in Today"
                                  : `Add to today (subtask of ${task.text})`
                              }
                              onClick={() => add(project, sub, task)}
                            >
                              {inTodayOf?.(sub) ? "✓ " : "↳ "}
                              {sub.text}
                            </button>
                          ))}
                        </div>
                      ))}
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
