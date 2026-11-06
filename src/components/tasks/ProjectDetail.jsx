import { useState } from "react";
import TaskRow, { SortableTaskList } from "./TaskRow";
import AddTaskMenu from "./AddTaskMenu";
import ProjectGoalBar, { DueChip } from "./ProjectGoalBar";
import Chevron from "../ui/Chevron";
import { useCategories } from "../../providers/categories";
import { removeCompletion } from "../../utils/progress";
import { addProjectItemToToday, isInToday } from "../../utils/projectLinks";
import { parseWorkFor } from "../../utils/taskTimer";
import { roundsOf } from "../../utils/taskLog";
import { newId } from "../../utils/ids";
import { useCompleteTask } from "./useCompleteTask";

export default function ProjectDetail({
  project,
  setProjects,
  allProjects,
  tasks,
  setTasks,
  setProgress,
}) {
  const [pendingConfirmID, setPendingConfirmID] = useState(null);
  const [showDone, setShowDone] = useState(false);
  // the due-date panel under the header, opened from its chip
  const [editingDue, setEditingDue] = useState(false);
  const { categories } = useCategories();

  const updateProjectTasks = (newTasks) => {
    setProjects(
      allProjects.map((p) =>
        p.id === project.id ? { ...p, tasks: newTasks } : p,
      ),
    );
  };

  const updateTask = (taskId, changes) => {
    updateProjectTasks(
      project.tasks.map((t) => (t.id === taskId ? { ...t, ...changes } : t)),
    );
  };

  const addTask = ({
    text,
    category,
    difficulty,
    priority,
    timeEstimate,
    workMinutes,
    description,
  }) => {
    updateProjectTasks([
      ...project.tasks,
      {
        id: newId(),
        text,
        category,
        difficulty,
        priority,
        timeEstimate,
        workMinutes: workMinutes || parseWorkFor(text),
        done: false,
        description: description || "",
        subtasks: [],
      },
    ]);
  };

  const requestComplete = (id) => setPendingConfirmID(id);
  const cancelComplete = () => setPendingConfirmID(null);

  // project completions count toward the week (and celebrate) just like Hub
  // ones
  const { complete, uncomplete } = useCompleteTask({
    list: project.tasks,
    setList: updateProjectTasks,
    setProgress,
  });
  const confirmComplete = (id, minutes = null) => {
    complete(id, minutes);
    setPendingConfirmID(null);
  };

  const removeTask = (id) => {
    const task = project.tasks.find((t) => t.id === id);
    roundsOf(task).forEach((e) =>
      setProgress((prev) =>
        removeCompletion(prev, task.category, categories, e.at),
      ),
    );
    updateProjectTasks(project.tasks.filter((t) => t.id !== id));
  };

  // adds a linked copy of the task (or a subtask, given its parent) to
  // Today's goals: checking either one off checks off the other. an item
  // already in Today isn't added twice
  const sendToToday = (item, parent) => {
    if (!setTasks) return;
    addProjectItemToToday(
      { projects: allProjects, setProjects, tasks, setTasks },
      project.id,
      item,
      parent,
    );
  };

  // subtasks are one level deep: the task's own subtasks are lifted to sit
  // right after it under the new parent. all fields are kept so promoting it
  // back restores the task. finished tasks can't be nested - their win is
  // already counted, and subtask checkboxes don't track that
  const nestTask = (taskId, parentId) => {
    const task = project.tasks.find((t) => t.id === taskId);
    if (!task || task.done || taskId === parentId) return;
    const { subtasks = [], ...fields } = task;
    updateProjectTasks(
      project.tasks
        .filter((t) => t.id !== taskId)
        .map((t) =>
          t.id === parentId
            ? { ...t, subtasks: [...t.subtasks, fields, ...subtasks] }
            : t,
        ),
    );
  };

  // back to a top-level task, placed right after its old parent
  const promoteSubtask = (parentId, subtaskId) => {
    const parent = project.tasks.find((t) => t.id === parentId);
    const sub = parent?.subtasks.find((s) => s.id === subtaskId);
    if (!sub) return;
    updateProjectTasks(
      project.tasks.flatMap((t) =>
        t.id === parentId
          ? [
              { ...t, subtasks: t.subtasks.filter((s) => s.id !== subtaskId) },
              { description: "", ...sub, subtasks: [] },
            ]
          : [t],
      ),
    );
  };

  // open tasks are drag-ordered; finished ones collect in a Done section
  // below (saved after the open ones)
  const openTasks = project.tasks.filter((t) => !t.done);
  const doneTasks = project.tasks.filter((t) => t.done);
  const reorderOpen = (next) => updateProjectTasks([...next, ...doneTasks]);

  // shared by the open (sortable) and done rows; each row drops itself from
  // nestTargets
  const rowProps = {
    pendingConfirmID,
    requestComplete,
    confirmComplete,
    cancelComplete,
    removeTask,
    updateTask,
    sendToToday,
    inTodayOf: (item) => isInToday(item, tasks),
    onUncomplete: uncomplete,
    nestTargets: project.tasks,
    onNest: nestTask,
    onPromoteSubtask: promoteSubtask,
    splitDoneSubtasks: true,
  };

  const doneCount = doneTasks.length;
  const total = project.tasks.length;

  return (
    <div>
      {/* header: name + add on top, a quiet line of progress and due date */}
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-main break-words leading-snug">
            {project.name}
          </h2>
          <div className="flex flex-wrap items-center gap-2 mt-1.5">
            <span className="text-xs text-soft">
              {total > 0 ? `${doneCount} of ${total} done` : "No tasks yet"}
            </span>
            <span className="text-faint text-xs" aria-hidden>
              ·
            </span>
            <DueChip
              project={project}
              open={editingDue}
              onToggle={() => setEditingDue((o) => !o)}
            />
          </div>
        </div>
        <div className="shrink-0">
          <AddTaskMenu onAdd={addTask} align="right" />
        </div>
      </div>
      {editingDue && (
        <ProjectGoalBar
          project={project}
          onClose={() => setEditingDue(false)}
          onChange={(changes) =>
            setProjects(
              allProjects.map((p) =>
                p.id === project.id ? { ...p, ...changes } : p,
              ),
            )
          }
        />
      )}

      {project.tasks.length === 0 && (
        <p className="text-sm text-soft italic py-2">
          Nothing here yet. Use + New Task to add the first step.
        </p>
      )}
      <div className="flex flex-col gap-1.5">
        <SortableTaskList
          tasks={openTasks}
          onReorder={reorderOpen}
          {...rowProps}
        />
      </div>

      {doneTasks.length > 0 && (
        <div className="mt-5">
          <button
            type="button"
            onClick={() => setShowDone((s) => !s)}
            aria-expanded={showDone}
            className="flex items-center gap-2 font-semibold text-xs text-soft uppercase tracking-wide mb-2 cursor-pointer"
          >
            <Chevron open={showDone} />
            Done
            <span className="text-faint font-normal normal-case tracking-normal">
              ({doneTasks.length})
            </span>
          </button>
          {showDone && (
            <div className="flex flex-col gap-1.5">
              {doneTasks.map((task) => (
                <TaskRow key={task.id} task={task} {...rowProps} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
