import { useState } from "react";
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import Popover from "../ui/Popover";
import Chevron from "../ui/Chevron";
import TaskForm from "./TaskForm";
import AddTaskMenu from "./AddTaskMenu";
import ConfirmComplete from "./ConfirmComplete";
import { PRIORITY_EMOJIS, DAY_LABELS } from "../../utils/TaskConstants";
import { localDateKey } from "../../utils/dates";
import { useCategories } from "../../providers/categories";
import { useCalm, calmFlag } from "../../providers/calm";
import { usePrefs } from "../../providers/prefs";

// "Tomorrow" / weekday if within a week / short date - shown as a meta chip
function deferredLabel(dateKey) {
  const today = localDateKey();
  if (dateKey === today) return null;
  const d = new Date(dateKey + "T12:00:00");
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (dateKey === localDateKey(tomorrow)) return "→ tomorrow";
  const diffDays = (d - new Date(today + "T12:00:00")) / 86400000;
  if (diffDays <= 7)
    return `→ ${DAY_LABELS[d.getDay()]} ${d.getDate()}`;
  return `→ ${d.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`;
}

// difficulty as a 1-3 dot gauge - distinct from priority's emoji+word
const DIFF_FILL = { Easy: 1, Medium: 2, Hard: 3 };
const DIFF_TONE = {
  Easy: "bg-green-400",
  Medium: "bg-violet-400",
  Hard: "bg-pink-400",
};

function DiffDots({ level }) {
  const n = DIFF_FILL[level] || 0;
  return (
    <span className="inline-flex items-center gap-0.5">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className={`w-1.5 h-1.5 rounded-full ${
            i < n ? DIFF_TONE[level] : "bg-gray-300/40"
          }`}
        />
      ))}
    </span>
  );
}
function GripIcon() {
  return (
    <svg viewBox="0 0 10 16" className="w-3 h-4" fill="currentColor">
      <circle cx="2" cy="2" r="1.5" />
      <circle cx="8" cy="2" r="1.5" />
      <circle cx="2" cy="8" r="1.5" />
      <circle cx="8" cy="8" r="1.5" />
      <circle cx="2" cy="14" r="1.5" />
      <circle cx="8" cy="14" r="1.5" />
    </svg>
  );
}

// hover-revealed actions; hover keeps them visible while the popover is open.
// nestTargets/onNest: offer "Make subtask of…" (projects only);
// onPromote: offer "Make its own task" on a subtask;
// onUncomplete: offer "Mark not done" on a finished task
function RowMenu({
  task,
  updateTask,
  removeTask,
  sendToToday,
  nestTargets = [],
  onNest,
  onPromote,
  onUncomplete,
}) {
  const [view, setView] = useState("menu"); // menu | edit | defer | nest

  const offset = (days) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return localDateKey(d);
  };
  const nextMonday = () => {
    const d = new Date();
    const add = ((8 - d.getDay()) % 7) || 7;
    d.setDate(d.getDate() + add);
    return localDateKey(d);
  };
  const deferTo = (dateKey, close) => {
    updateTask(task.id, { deferredUntil: dateKey });
    close();
  };
  const showDefer = !sendToToday && !task.done;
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
              open ? "opacity-100" : "opacity-0 group-hover:opacity-100 pointer-coarse:opacity-100"
            }`}
            title="Task actions"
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
                onChange={(e) => e.target.value && deferTo(e.target.value, close)}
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
            {onNest && !task.done && nestTargets.length > 0 && (
              <button
                type="button"
                className="text-left px-2 py-1.5 text-sm rounded hover:pill cursor-pointer"
                onClick={() => setView("nest")}
              >
                ↳ Make subtask of…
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
            {showDefer && !task.deferredUntil && (
              <button
                type="button"
                className="text-left px-2 py-1.5 text-sm rounded hover:pill cursor-pointer"
                onClick={() => setView("defer")}
              >
                → Move to…
              </button>
            )}
            {task.deferredUntil && !task.done && (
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

// one subtask line; the grip appears on hover like the task grip
function SortableSubtask({ sub, onToggle, updateSubtask, removeSubtask, onPromote, sendToToday }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: sub.id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`group/sub relative flex items-center gap-2 text-sm rounded ${
        isDragging ? "z-10 pill shadow-sm" : ""
      }`}
    >
      <button
        {...attributes}
        {...listeners}
        type="button"
        title="Drag to reorder"
        aria-label="Drag to reorder subtask"
        className="absolute -left-5 cursor-grab active:cursor-grabbing text-faint hover:text-soft touch-none opacity-0 group-hover/sub:opacity-100 focus:opacity-100 pointer-coarse:opacity-100 transition-opacity"
      >
        <GripIcon />
      </button>
      <input
        type="checkbox"
        checked={sub.done}
        onChange={() => onToggle(sub.id)}
        className="cursor-pointer w-4 h-4 shrink-0 accent-(--btn-bottom)"
      />
      <span className={sub.done ? "line-through text-soft flex-1" : "flex-1"}>
        {sub.text}
      </span>
      <span className="text-xs text-faint shrink-0 flex items-center gap-1.5">
        {sub.difficulty && (
          <span title={`Difficulty: ${sub.difficulty}`}>
            <DiffDots level={sub.difficulty} />
          </span>
        )}
        {[sub.timeEstimate].filter(Boolean).join(" · ")}
      </span>
      <RowMenu
        task={sub}
        updateTask={updateSubtask}
        removeTask={removeSubtask}
        onPromote={onPromote}
        sendToToday={sendToToday}
      />
    </div>
  );
}

// own DndContext: subtask drags stay inside this task and never reach the
// Hub's board-level context (widget reordering)
function SubtaskList({ subtasks, onReorder, ...rowProps }) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const onDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    const from = subtasks.findIndex((s) => s.id === active.id);
    const to = subtasks.findIndex((s) => s.id === over.id);
    if (from !== -1 && to !== -1) onReorder(arrayMove(subtasks, from, to));
  };
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={subtasks.map((s) => s.id)} strategy={verticalListSortingStrategy}>
        {subtasks.map((sub) => (
          <SortableSubtask key={sub.id} sub={sub} {...rowProps} />
        ))}
      </SortableContext>
    </DndContext>
  );
}

export default function TaskRow({
  task,
  pendingConfirmID,
  requestComplete,
  confirmComplete,
  cancelComplete,
  removeTask,
  updateTask,
  focusId,
  setFocus,
  onUncomplete,
  sendToToday,
  nestTargets,
  onNest,
  onPromoteSubtask,
  // projects: checked subtasks move into a collapsed "Done" area below
  splitDoneSubtasks = false,
  // extra class on the task-name button (e.g. "text-sm" for the hub list)
  nameClass = "",
}) {
  const [expanded, setExpanded] = useState(false);
  const [showDoneSubs, setShowDoneSubs] = useState(false);
  const { emojiFor } = useCategories();

  const addSubtask = (data) => {
    updateTask(task.id, {
      subtasks: [...task.subtasks, { id: Date.now(), done: false, ...data }],
    });
  };

  const updateSubtask = (subtaskId, changes) => {
    updateTask(task.id, {
      subtasks: task.subtasks.map((s) =>
        s.id === subtaskId ? { ...s, ...changes } : s,
      ),
    });
  };

  const toggleSubtask = (subtaskId) => {
    updateTask(task.id, {
      subtasks: task.subtasks.map((s) =>
        s.id === subtaskId ? { ...s, done: !s.done } : s,
      ),
    });
  };

  const removeSubtask = (subtaskId) => {
    updateTask(task.id, {
      subtasks: task.subtasks.filter((s) => s.id !== subtaskId),
    });
  };

  const calm = useCalm();
  const simpleRows = calmFlag(calm, "simpleRows");
  const quietMeta = calmFlag(calm, "quietMeta");
  // calm's simpler rows or the Settings switch: check off without the overlay
  const askFirst = usePrefs().confirmComplete && !simpleRows;
  const doneSubtasks = task.subtasks.filter((s) => s.done).length;
  const subtitle = task.description?.split("\n")[0];
  // labeled bits: difficulty dots · priority emoji+word · time · category emoji+name
  const metaBits = [
    task.started && !task.done ? "started" : null,
    task.deferredUntil && !task.done ? deferredLabel(task.deferredUntil) : null,
    task.timeEstimate,
  ].filter(Boolean);
  const categoryBit = task.category
    ? `${emojiFor(task.category)} ${task.category}`.trim()
    : null;
  const priorityBit = task.priority
    ? `${PRIORITY_EMOJIS[task.priority] || ""} ${task.priority} priority`
    : null;
  const hasMeta =
    metaBits.length > 0 || priorityBit || categoryBit || task.difficulty;
  return (
    <div
      className={`group relative flex flex-col gap-1 pill rounded-md px-3 py-2 ${
        task.done ? "opacity-60" : ""
      }`}
    >
      <div className="flex items-center gap-2.5">
        {/* big themed checkbox */}
        <input
          type="checkbox"
          className="cursor-pointer w-5 h-5 shrink-0 accent-(--btn-bottom)"
          checked={task.done}
          onChange={() =>
            askFirst ? requestComplete(task.id) : confirmComplete(task.id)
          }
          disabled={task.done}
        />

        {/* text expands the row */}
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          className={`flex-1 text-left cursor-pointer ${nameClass} ${
            task.done ? "line-through text-soft" : ""
          }`}
        >
          {task.text}
        </button>

        {/* right-side info/action cluster, compact, actions reveal on hover */}
        <div className="flex items-center gap-2 shrink-0">
          {!simpleRows && task.subtasks.length > 0 && (
            <span className="text-xs text-soft">
              {doneSubtasks}/{task.subtasks.length}
            </span>
          )}

          {setFocus && !task.done && (
            <button
              type="button"
              onClick={() => setFocus(focusId === task.id ? null : task.id)}
              title={focusId === task.id ? "Unpin focus" : "Pin as focus"}
              aria-label={focusId === task.id ? "Unpin focus" : "Pin as focus"}
              className={`cursor-pointer text-sm transition-opacity ${
                focusId === task.id
                  ? "opacity-100"
                  : "opacity-0 group-hover:opacity-100 focus:opacity-100 pointer-coarse:opacity-100 text-soft"
              }`}
            >
              📌
            </button>
          )}

          <RowMenu
            task={task}
            updateTask={updateTask}
            removeTask={removeTask}
            sendToToday={sendToToday}
            nestTargets={nestTargets}
            onNest={onNest}
            onUncomplete={onUncomplete}
          />
        </div>
      </div>

      {/* quiet meta line + optional subtitle */}
      {!simpleRows && (quietMeta ? (!expanded && subtitle) : (hasMeta || (!expanded && subtitle))) && (
        <div className="pl-9 flex flex-col">
          {!quietMeta && hasMeta && (
            <span className="text-xs text-faint flex items-center gap-2">
              {task.difficulty && (
                <span
                  className="inline-flex items-center gap-1"
                  title={`Difficulty: ${task.difficulty}`}
                >
                  <DiffDots level={task.difficulty} />
                </span>
              )}
              {[priorityBit, ...metaBits, categoryBit]
                .filter(Boolean)
                .join(" · ")}
            </span>
          )}
          {!expanded && subtitle && (
            <span className="text-xs text-faint italic truncate max-w-md">
              {subtitle}
            </span>
          )}
        </div>
      )}

      {expanded && (
        <div className="pl-9 flex flex-col gap-2 pt-1">
          {task.description && (
            <p className="text-sm text-soft whitespace-pre-wrap">
              {task.description}
            </p>
          )}


          <div className="flex flex-col gap-1.5">
            {(() => {
              const rowProps = {
                onToggle: toggleSubtask,
                updateSubtask,
                removeSubtask,
                onPromote:
                  onPromoteSubtask &&
                  ((subId) => onPromoteSubtask(task.id, subId)),
                sendToToday: sendToToday && ((sub) => sendToToday(sub, task)),
              };
              if (!splitDoneSubtasks) {
                return (
                  <SubtaskList
                    subtasks={task.subtasks}
                    onReorder={(subtasks) => updateTask(task.id, { subtasks })}
                    {...rowProps}
                  />
                );
              }
              const open = task.subtasks.filter((s) => !s.done);
              const done = task.subtasks.filter((s) => s.done);
              return (
                <>
                  {/* reordering only shuffles open ones; done stay after */}
                  <SubtaskList
                    subtasks={open}
                    onReorder={(next) =>
                      updateTask(task.id, { subtasks: [...next, ...done] })
                    }
                    {...rowProps}
                  />
                  {done.length > 0 && (
                    <div className="flex flex-col gap-1.5">
                      <button
                        type="button"
                        onClick={() => setShowDoneSubs((o) => !o)}
                        className="flex items-center gap-1.5 text-xs text-faint hover:text-main cursor-pointer w-fit"
                      >
                        <Chevron open={showDoneSubs} />
                        Done ({done.length})
                      </button>
                      {showDoneSubs && (
                        <div className="flex flex-col gap-1.5 opacity-70">
                          <SubtaskList
                            subtasks={done}
                            onReorder={(next) =>
                              updateTask(task.id, { subtasks: [...open, ...next] })
                            }
                            {...rowProps}
                          />
                        </div>
                      )}
                    </div>
                  )}
                </>
              );
            })()}

            <AddTaskMenu onAdd={addSubtask} label="+ Subtask" />
          </div>
        </div>
      )}

      {pendingConfirmID === task.id && (
        <ConfirmComplete
          task={task}
          onConfirm={confirmComplete}
          onCancel={cancelComplete}
        />
      )}
    </div>
  );
}
