import { useRef, useState } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import TaskRow from "./TaskRow";
import AddTaskMenu from "./AddTaskMenu";
import ProjectGoalBar, { DueChip } from "./ProjectGoalBar";
import ProjectSection, { TaskGroup } from "./ProjectSection";
import Chevron from "../ui/Chevron";
import { useCategories } from "../../providers/categories";
import { removeCompletion } from "../../utils/progress";
import { addProjectItemToToday, isInToday } from "../../utils/projectLinks";
import { parseWorkFor } from "../../utils/taskTimer";
import { roundsOf } from "../../utils/taskLog";
import { newId } from "../../utils/ids";
import { groupId, useProjectSections } from "../../utils/projectSections";
import { useProjectNotes } from "../../utils/projectNotes";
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
  // "+ Section": the name box for a new section
  const [addingSection, setAddingSection] = useState(false);
  const [sectionName, setSectionName] = useState("");
  // the always-there "Add a task…" line above the list
  const [quickText, setQuickText] = useState("");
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
    section,
    due,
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
        ...(section ? { section } : {}),
        ...(due ? { due } : {}),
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
              // a subtask made inside the parent takes the parent's section
              {
                description: "",
                ...(t.section ? { section: t.section } : {}),
                ...sub,
                subtasks: [],
              },
            ]
          : [t],
      ),
    );
  };

  // open tasks are drag-ordered; finished ones collect in a Done section
  // below (saved after the open ones)
  const openTasks = project.tasks.filter((t) => !t.done);
  const doneTasks = project.tasks.filter((t) => t.done);

  // the project's own sections (not the app-wide categories). open tasks
  // without one lead, then each section's. a drag reorders a group: its
  // tasks swap among the slots they already hold, so the rest keep theirs
  const {
    sections,
    add: addSectionName,
    rename: renameSectionName,
    remove: removeSectionName,
    isFolded,
    toggleFold,
  } = useProjectSections(project.id, project.tasks);
  const unsectioned = openTasks.filter((t) => !t.section);
  const inSection = (name) => openTasks.filter((t) => t.section === name);
  const reorderGroup = (group, next) => {
    const ids = new Set(group.map((t) => t.id));
    let i = 0;
    const open = openTasks.map((t) => (ids.has(t.id) ? next[i++] : t));
    updateProjectTasks([...open, ...doneTasks]);
  };
  // drops a task's section (back to "no section")
  const withoutSection = (t) =>
    Object.fromEntries(Object.entries(t).filter(([k]) => k !== "section"));

  // dragging: all groups share one DndContext, so a task can cross into
  // another section. it joins the section under the pointer while still
  // being dragged (that list makes room, as Hub cards do between columns),
  // placed before the task it's over (or last in an empty section); the drop
  // then settles its spot. Esc puts everything back
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const beforeDrag = useRef(null);
  // a task is mid-drag: empty groups show their drop zones
  const [dragging, setDragging] = useState(false);
  // the group a task or drop zone belongs to
  const groupOf = (id) => {
    if (typeof id === "string" && id.startsWith("sec:")) return id;
    const t = openTasks.find((x) => x.id === id);
    return t ? groupId(t.section) : null;
  };
  const onDragStart = () => {
    beforeDrag.current = project.tasks;
    setDragging(true);
  };
  const onDragOver = ({ active, over }) => {
    if (!over) return;
    const from = groupOf(active.id);
    const to = groupOf(over.id);
    if (!from || !to || from === to) return;
    // a folded section shows no rows to make room in: it takes the task on
    // drop instead (onDragEnd)
    const toSection = to.slice(4);
    if (toSection && isFolded(toSection)) return;
    const moving = openTasks.find((t) => t.id === active.id);
    const section = to.slice(4) || null;
    const moved = section ? { ...moving, section } : withoutSection(moving);
    const rest = openTasks.filter((t) => t.id !== active.id);
    const overIndex = rest.findIndex((t) => t.id === over.id);
    // over an empty section's drop zone: after that section's last task, or
    // at the end
    const lastInTarget = rest.findLastIndex((t) => groupId(t.section) === to);
    const at =
      overIndex !== -1
        ? overIndex
        : lastInTarget !== -1
          ? lastInTarget + 1
          : rest.length;
    updateProjectTasks([
      ...rest.slice(0, at),
      moved,
      ...rest.slice(at),
      ...doneTasks,
    ]);
  };
  const onDragEnd = ({ active, over }) => {
    beforeDrag.current = null;
    setDragging(false);
    if (!over || active.id === over.id) return;
    // dropped on a folded section: it goes in there, at the end
    const toSection = groupOf(over.id)?.slice(4);
    if (
      toSection &&
      isFolded(toSection) &&
      groupOf(active.id) !== groupOf(over.id)
    ) {
      const moving = openTasks.find((t) => t.id === active.id);
      const rest = openTasks.filter((t) => t.id !== active.id);
      updateProjectTasks([
        ...rest,
        { ...moving, section: toSection },
        ...doneTasks,
      ]);
      return;
    }
    const group = openTasks.filter(
      (t) => groupId(t.section) === groupOf(active.id),
    );
    const a = group.findIndex((t) => t.id === active.id);
    const b = group.findIndex((t) => t.id === over.id);
    if (a !== -1 && b !== -1) reorderGroup(group, arrayMove(group, a, b));
  };
  const onDragCancel = () => {
    if (beforeDrag.current) updateProjectTasks(beforeDrag.current);
    beforeDrag.current = null;
    setDragging(false);
  };
  // name null: back to no section
  const setSection = (taskId, name) =>
    updateProjectTasks(
      project.tasks.map((t) =>
        t.id !== taskId
          ? t
          : name
            ? { ...t, section: name }
            : withoutSection(t),
      ),
    );
  const renameSection = (oldName, newName) => {
    if (!renameSectionName(oldName, newName)) return false;
    const trimmed = newName.trim();
    updateProjectTasks(
      project.tasks.map((t) =>
        t.section === oldName ? { ...t, section: trimmed } : t,
      ),
    );
    return true;
  };
  const deleteSection = (name) => {
    removeSectionName(name);
    updateProjectTasks(
      project.tasks.map((t) => (t.section === name ? withoutSection(t) : t)),
    );
  };
  const submitSection = () => {
    if (addSectionName(sectionName)) {
      setSectionName("");
      setAddingSection(false);
    }
  };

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
    dueDates: true,
    sections,
    onSection: setSection,
  };

  const doneCount = doneTasks.length;
  const total = project.tasks.length;
  const quickAdd = () => {
    const text = quickText.trim();
    if (!text) return;
    addTask({ text });
    setQuickText("");
  };

  // notes (utils/projectNotes): a header chip opens them; a project that has
  // some opens with them showing (ProjectDetail is keyed per project)
  const [notes, setNotes] = useProjectNotes(project.id);
  const [notesOpen, setNotesOpen] = useState(() => !!notes);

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
            <button
              type="button"
              onClick={() => setNotesOpen((o) => !o)}
              aria-expanded={notesOpen}
              className={`text-xs rounded-full px-2.5 py-0.5 cursor-pointer transition-colors ${
                notesOpen
                  ? "pill-hover text-main"
                  : "pill pill-hover text-soft hover:text-main"
              }`}
            >
              📝 {notes ? "Notes" : "Add notes"}
            </button>
          </div>
        </div>
        <div className="shrink-0">
          <AddTaskMenu onAdd={addTask} align="right" showDue />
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
      {notesOpen && (
        <div className="mb-4">
          <textarea
            autoFocus={!notes}
            maxLength={10000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Links, ideas, context for this project…"
            aria-label={`Notes for ${project.name}`}
            rows={Math.min(10, Math.max(3, notes.split("\n").length + 1))}
            className="field w-full px-3 py-2 text-sm resize-y"
          />
          <p className="text-xs text-faint mt-1">Saved as you type.</p>
        </div>
      )}

      {/* quick add (no section): Enter adds a plain task; + New Task has
          every option. + Section starts a new section */}
      <div className="flex gap-2 mb-3">
        <input
          maxLength={200}
          value={quickText}
          onChange={(e) => setQuickText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && quickAdd()}
          placeholder={total === 0 ? "Add the first step…" : "Add a task…"}
          aria-label="Add a task"
          className="field flex-1 min-w-0 px-3 py-1.5 text-sm"
        />
        {addingSection ? (
          <input
            autoFocus
            maxLength={60}
            value={sectionName}
            onChange={(e) => setSectionName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") submitSection();
              if (e.key === "Escape") {
                setSectionName("");
                setAddingSection(false);
              }
            }}
            onBlur={() => !sectionName.trim() && setAddingSection(false)}
            placeholder="Section name"
            aria-label="New section name"
            className="field w-40 px-3 py-1.5 text-sm"
          />
        ) : (
          <button
            type="button"
            onClick={() => setAddingSection(true)}
            className="shrink-0 text-sm text-soft hover:text-main rounded-lg px-3 py-1.5 border border-dashed border-(--field-border) hover:border-(--btn-bottom) cursor-pointer transition-colors"
          >
            + Section
          </button>
        )}
      </div>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={onDragCancel}
      >
        <TaskGroup
          id={groupId(null)}
          tasks={unsectioned}
          rowProps={rowProps}
          dragging={dragging}
          emptyLabel="No section"
        />
        {sections.map((name) => (
          <ProjectSection
            key={name}
            name={name}
            tasks={inSection(name)}
            rowProps={rowProps}
            onAdd={(text) => addTask({ text, section: name })}
            onRename={(newName) => renameSection(name, newName)}
            onDelete={() => deleteSection(name)}
            dragging={dragging}
            folded={isFolded(name)}
            onToggleFold={() => toggleFold(name)}
          />
        ))}
      </DndContext>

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
