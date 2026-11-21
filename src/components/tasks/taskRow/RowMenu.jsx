import { useState } from "react";
import Popover from "../../ui/Popover";
import TaskForm from "../TaskForm";
import { localDateKey } from "../../../utils/dates";

// hover-revealed actions; hover keeps them visible while the popover is open.
// nestTargets/onNest: offer "Make subtask of…" (projects only);
// sections/onSection: offer "Move to section…" (projects with sections);
// onPromote: offer "Make its own task" on a subtask;
// onUncomplete: offer "Mark not done" on a finished task
export default function RowMenu({
  task,
  updateTask,
  removeTask,
  sendToToday,
  // projects: this task already has a linked copy in Today
  inToday = false,
  nestTargets = [],
  onNest,
  sections = [],
  onSection,
  onPromote,
  onUncomplete,
  // projects: the edit form offers a due date
  showDue = false,
}) {
  const [view, setView] = useState("menu"); // menu | edit | defer | nest | section

  const offset = (days) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return localDateKey(d);
  };
  const nextMonday = () => {
    const d = new Date();
    const add = (8 - d.getDay()) % 7 || 7;
    d.setDate(d.getDate() + add);
    return localDateKey(d);
  };
  const deferTo = (dateKey, close) => {
    updateTask(task.id, { deferredUntil: dateKey });
    close();
  };
  // a deferral only counts until its date arrives; after that the task is a
  // normal Today goal again and can be moved anew
  const deferred = !!task.deferredUntil && task.deferredUntil > localDateKey();
  // deferring is for Today goals; project rows offer "Add to Today" instead
  const showDefer = !sendToToday && !inToday && !task.done;
  return (
    <Popover
      align="right"
      button={({ toggle, open }) => {
        // reopening always lands back on the menu view
        if (!open && view !== "menu") setView("menu");
        return (
          <button
            type="button"
            onClick={toggle}
            className={`cursor-pointer text-soft hover:text-(--text-main) transition-opacity text-sm px-1 ${
              open
                ? "opacity-100"
                : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
            }`}
            title="Task actions"
            aria-label={`Actions for ${task.text}`}
          >
            ⋯
          </button>
        );
      }}
      panelClassName={view === "menu" ? "w-44" : "w-72"}
    >
      {({ close }) =>
        view === "edit" ? (
          <TaskForm
            task={task}
            submitLabel="Save"
            showDue={showDue}
            onCancel={() => setView("menu")}
            onSubmit={(changes) => {
              updateTask(task.id, changes);
              setView("menu");
              close();
            }}
          />
        ) : view === "nest" ? (
          <div className="flex flex-col">
            <p className="text-xs font-semibold text-faint uppercase px-2 pb-1">
              Make it a subtask of…
            </p>
            <div className="flex flex-col max-h-60 overflow-y-auto">
              {nestTargets.map((target) => (
                <button
                  key={target.id}
                  type="button"
                  className="text-left px-2 py-1.5 text-sm rounded hover:pill cursor-pointer truncate"
                  onClick={() => {
                    close();
                    onNest(task.id, target.id);
                  }}
                >
                  {target.text}
                </button>
              ))}
            </div>
            {task.subtasks?.length > 0 && (
              <p className="text-xs text-faint px-2 pt-1">
                Its subtasks come along too.
              </p>
            )}
            <button
              type="button"
              className="text-left px-2 py-1.5 text-xs rounded text-soft hover:text-main cursor-pointer mt-1"
              onClick={() => setView("menu")}
            >
              ← Back
            </button>
          </div>
        ) : view === "section" ? (
          <div className="flex flex-col">
            <p className="text-xs font-semibold text-faint uppercase px-2 pb-1">
              Move to section
            </p>
            <div className="flex flex-col max-h-60 overflow-y-auto">
              {[null, ...sections].map((name) => {
                const current = (task.section || null) === name;
                return (
                  <button
                    key={name ?? "-"}
                    type="button"
                    className={`text-left px-2 py-1.5 text-sm rounded cursor-pointer truncate ${
                      current ? "pill font-semibold text-main" : "hover:pill"
                    }`}
                    onClick={() => {
                      close();
                      if (!current) onSection(task.id, name);
                    }}
                  >
                    {current ? "✓ " : ""}
                    {name ?? "No section"}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              className="text-left px-2 py-1.5 text-xs rounded text-soft hover:text-main cursor-pointer mt-1"
              onClick={() => setView("menu")}
            >
              ← Back
            </button>
          </div>
        ) : view === "defer" ? (
          <div className="flex flex-col">
            <p className="text-xs font-semibold text-faint uppercase px-2 pb-1">
              Come back to it…
            </p>
            <button
              type="button"
              className="text-left px-2 py-1.5 text-sm rounded hover:pill cursor-pointer"
              onClick={() => deferTo(offset(1), close)}
            >
              Tomorrow
            </button>
            <button
              type="button"
              className="text-left px-2 py-1.5 text-sm rounded hover:pill cursor-pointer"
              onClick={() => deferTo(nextMonday(), close)}
            >
              Next week
            </button>
            <label className="text-xs text-soft px-2 py-1.5 flex items-center gap-2">
              Pick a day
              <input
                type="date"
                min={offset(1)}
                onChange={(e) =>
                  e.target.value && deferTo(e.target.value, close)
                }
                className="field px-2 py-1 text-sm flex-1 min-w-0 cursor-pointer"
              />
            </label>
            <button
              type="button"
              className="text-left px-2 py-1.5 text-xs rounded text-soft hover:text-main cursor-pointer mt-1"
              onClick={() => setView("menu")}
            >
              ← Back
            </button>
          </div>
        ) : (
          <div className="flex flex-col">
            <button
              type="button"
              className="text-left px-2 py-1.5 text-sm rounded hover:pill cursor-pointer"
              onClick={() => setView("edit")}
            >
              ✎ Edit
            </button>
            {sendToToday && !task.done && (
              <button
                type="button"
                className="text-left px-2 py-1.5 text-sm rounded hover:pill cursor-pointer"
                onClick={() => {
                  sendToToday(task);
                  close();
                }}
              >
                → Add to Today
              </button>
            )}
            {inToday && !task.done && (
              <span className="px-2 py-1.5 text-sm text-faint">✓ In Today</span>
            )}
            {onNest && !task.done && nestTargets.length > 0 && (
              <button
                type="button"
                className="text-left px-2 py-1.5 text-sm rounded hover:pill cursor-pointer"
                onClick={() => setView("nest")}
              >
                ↳ Make subtask of…
              </button>
            )}
            {onSection && !task.done && sections.length > 0 && (
              <button
                type="button"
                className="text-left px-2 py-1.5 text-sm rounded hover:pill cursor-pointer"
                onClick={() => setView("section")}
              >
                ▤ Move to section…
              </button>
            )}
            {onPromote && (
              <button
                type="button"
                className="text-left px-2 py-1.5 text-sm rounded hover:pill cursor-pointer"
                onClick={() => {
                  close();
                  onPromote(task.id);
                }}
              >
                ↰ Make its own task
              </button>
            )}
            {showDefer && !deferred && (
              <button
                type="button"
                className="text-left px-2 py-1.5 text-sm rounded hover:pill cursor-pointer"
                onClick={() => setView("defer")}
              >
                → Reschedule…
              </button>
            )}
            {deferred && !task.done && (
              <button
                type="button"
                className="text-left px-2 py-1.5 text-sm rounded hover:pill cursor-pointer"
                onClick={() => {
                  updateTask(task.id, { deferredUntil: undefined });
                  close();
                }}
              >
                ⟲ Back to Today
              </button>
            )}
            {onUncomplete && task.done && (
              <button
                type="button"
                className="text-left px-2 py-1.5 text-sm rounded hover:pill cursor-pointer"
                onClick={() => {
                  close();
                  onUncomplete(task.id);
                }}
              >
                ↺ Mark not done
              </button>
            )}
            <button
              type="button"
              className="text-left px-2 py-1.5 text-sm rounded hover:pill cursor-pointer text-soft"
              onClick={() => {
                removeTask(task.id);
                close();
              }}
            >
              ✕ Delete
            </button>
          </div>
        )
      }
    </Popover>
  );
}
