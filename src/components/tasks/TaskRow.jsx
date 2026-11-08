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
import ConfirmComplete from "./ConfirmComplete";
import TaskTimerControl from "./TaskTimerControl";
import RowMenu from "./taskRow/RowMenu";
import RoundsEditor from "./taskRow/RoundsEditor";
import SubtaskSection from "./taskRow/SubtaskSection";
import TaskMeta from "./taskRow/TaskMeta";
import { GripIcon } from "./taskRow/icons";
import { roundsOf, totalMinutes, isOnDay } from "../../utils/taskLog";
import { useToday } from "../../utils/useToday";
import { useCalm, calmFlag } from "../../providers/calm";
import { usePrefs } from "../../providers/prefs";
import { useProjectLink } from "../../utils/projectLinks";

// one draggable goal; translate-only so rows of different heights (an
// expanded one) don't get stretched while they shuffle. exported for lists
// that share one DndContext across groups (a project's sections)
export function SortableTaskRow(props) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: props.task.id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={isDragging ? "relative z-10 rounded-md shadow-sm" : ""}
    >
      <TaskRow {...props} dragHandle={{ ...attributes, ...listeners }} />
    </div>
  );
}

// own DndContext like SubtaskList: a goal drag stays inside its list (one
// group) and never reaches the Hub's widget context
export function SortableTaskList({ tasks, onReorder, ...rowProps }) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const onDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    const from = tasks.findIndex((t) => t.id === active.id);
    const to = tasks.findIndex((t) => t.id === over.id);
    if (from !== -1 && to !== -1) onReorder(arrayMove(tasks, from, to));
  };
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
    >
      <SortableContext
        items={tasks.map((t) => t.id)}
        strategy={verticalListSortingStrategy}
      >
        {tasks.map((task) => (
          <SortableTaskRow key={task.id} task={task} {...rowProps} />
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
  // projects: (item) => true when the item already has a linked Today copy
  inTodayOf,
  nestTargets,
  onNest,
  // projects: the project's own sections, and onSection(taskId, name|null)
  sections,
  onSection,
  // projects: tasks can have a due date (edit form)
  dueDates = false,
  onPromoteSubtask,
  // projects: checked subtasks move into a collapsed "Done" area below
  splitDoneSubtasks = false,
  // extra class on the task-name button (e.g. "text-sm" for the hub list)
  nameClass = "",
  // field the row is grouped under ("category" | "priority" | "difficulty"):
  // the group header already shows it, so the meta line skips it
  hiddenField,
  // attributes+listeners from SortableTaskRow: shows the drag grip
  dragHandle,
}) {
  const [expanded, setExpanded] = useState(false);
  const [showDoneSubs, setShowDoneSubs] = useState(false);

  const calm = useCalm();
  const simpleRows = calmFlag(calm, "simpleRows");
  const quietMeta = calmFlag(calm, "quietMeta");
  // calm's simpler rows or the Settings switch: check off without the overlay
  const { confirmComplete: confirmPref, stacking } = usePrefs();
  const askFirst = confirmPref && !simpleRows;
  const doneSubtasks = task.subtasks.filter((s) => s.done).length;
  const today = useToday();
  const rounds = roundsOf(task);
  // rounds can be edited on the day they happened
  const todayRounds = rounds.filter((e) => isOnDay(e.at, today));
  const worked = totalMinutes(task);
  // repeating is opt-in per completion: a task finished today offers +1 to
  // log another round ("Drink water ×2"); ordinary check-offs log one
  const canStack = stacking && task.done && isOnDay(task.completedAt, today);
  // Today: the project this goal was sent from (linked: done mirrors both
  // ways). projects: whether this task is in Today right now
  const fromProject = useProjectLink(task.id);
  const inToday = !!inTodayOf?.(task);
  return (
    <div
      className={`group relative flex flex-col gap-1 pill rounded-md px-3 py-2 ${
        task.done ? "opacity-60" : ""
      }`}
    >
      <div className="flex items-center gap-2.5">
        {dragHandle && (
          <button
            {...dragHandle}
            type="button"
            title="Drag to reorder"
            aria-label="Drag to reorder goal"
            className="-ml-1.5 -mr-1 shrink-0 cursor-grab active:cursor-grabbing text-faint hover:text-soft touch-none opacity-0 group-hover:opacity-100 focus:opacity-100 pointer-coarse:opacity-100 transition-opacity"
          >
            <GripIcon />
          </button>
        )}
        {/* big themed checkbox */}
        <input
          type="checkbox"
          aria-label={`Mark "${task.text}" ${task.done ? "not done" : "done"}`}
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
        {fromProject && (
          <span
            className="text-xs text-faint shrink-0 max-w-32 truncate"
            title={`From the project "${fromProject.name}": checking it off here checks it off there too`}
          >
            📁 {fromProject.name}
          </span>
        )}
        {inToday && !task.done && (
          <span
            className="chip rounded-full px-2 py-0.5 text-xs text-soft shrink-0"
            title="This task is in Today's goals: checking it off either place checks off both"
          >
            In Today
          </span>
        )}

        {/* right-side info/action cluster, compact, actions reveal on hover */}
        <div className="flex items-center gap-2 shrink-0">
          <TaskTimerControl
            task={task}
            onLogRound={(minutes) => confirmComplete(task.id, minutes)}
          />
          {canStack && (
            <button
              type="button"
              onClick={() => confirmComplete(task.id)}
              title="Did it again: log another round"
              aria-label={`Did it again: log another round of "${task.text}"`}
              className="chip rounded-full px-2 py-0.5 text-xs font-semibold text-soft hover:text-main cursor-pointer opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus:opacity-100 pointer-coarse:opacity-100 transition-opacity"
            >
              +1
            </button>
          )}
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
              aria-label={`${focusId === task.id ? "Unpin focus" : "Pin as focus"}: ${task.text}`}
              aria-pressed={focusId === task.id}
              className={`cursor-pointer text-sm transition-opacity ${
                focusId === task.id
                  ? "opacity-100"
                  : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus:opacity-100 pointer-coarse:opacity-100 text-soft"
              }`}
            >
              📌
            </button>
          )}

          <RowMenu
            task={task}
            updateTask={updateTask}
            removeTask={removeTask}
            sendToToday={inToday ? undefined : sendToToday}
            inToday={inToday}
            nestTargets={nestTargets?.filter((t) => t.id !== task.id)}
            onNest={onNest}
            sections={sections}
            onSection={onSection}
            showDue={dueDates}
            onUncomplete={onUncomplete}
          />
        </div>
      </div>

      {/* quiet meta line + optional subtitle */}
      {!simpleRows && (
        <TaskMeta
          task={task}
          rounds={rounds}
          worked={worked}
          expanded={expanded}
          quietMeta={quietMeta}
          hiddenField={hiddenField}
        />
      )}

      {expanded && (
        <div className="pl-9 flex flex-col gap-2 pt-1">
          {task.description && (
            <p className="text-sm text-soft whitespace-pre-wrap">
              {task.description}
            </p>
          )}

          {todayRounds.length > 0 && (
            <RoundsEditor
              rounds={todayRounds}
              timed={!!task.workMinutes}
              onMinutes={(entryId, minutes) =>
                updateTask(task.id, {
                  log: rounds.map((e) =>
                    e.id === entryId ? { ...e, minutes } : e,
                  ),
                })
              }
              onRemove={
                onUncomplete
                  ? (entryId) => onUncomplete(task.id, entryId)
                  : null
              }
            />
          )}

          <SubtaskSection
            task={task}
            updateTask={updateTask}
            sendToToday={sendToToday}
            onPromoteSubtask={onPromoteSubtask}
            splitDoneSubtasks={splitDoneSubtasks}
            showDoneSubs={showDoneSubs}
            setShowDoneSubs={setShowDoneSubs}
          />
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
