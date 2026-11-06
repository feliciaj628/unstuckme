import { useState } from "react";
import { useSearchParams } from "react-router-dom";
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
import ProjectDetail from "../components/tasks/ProjectDetail";
import { GripIcon } from "../components/tasks/taskRow/icons";
import Chevron from "../components/ui/Chevron";
import Popover from "../components/ui/Popover";
import PageTitle from "../components/ui/PageTitle";
import { formatDue } from "../utils/goalDates";
import { newId } from "../utils/ids";
import { useFinishedProjects } from "../utils/finishedProjects";
import { useProjectOrder } from "../utils/projectOrder";

// project accent colors - quiet dot beside the name
const PROJECT_COLORS = {
  red: "bg-red-400",
  orange: "bg-orange-400",
  yellow: "bg-yellow-400",
  green: "bg-green-400",
  blue: "bg-blue-400",
  violet: "bg-violet-400",
};

// one project in the sidebar - click to select, hover reveals edit/delete.
// shows progress (done / total, with a thin bar); finished: it sits in the
// Finished section, dimmed, and the menu offers Reopen
function ProjectRow({
  project,
  selected,
  finished,
  onSelect,
  onRename,
  onDelete,
  onPin,
  onColor,
  onFinish,
  // attributes+listeners from SortableProjectList: shows the drag grip
  dragHandle,
}) {
  const total = project.tasks.length;
  const doneCount = project.tasks.filter((t) => t.done).length;
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(project.name);
  const [confirming, setConfirming] = useState(false);

  const commitRename = () => {
    if (name.trim()) onRename(name);
    else setName(project.name);
    setEditing(false);
  };

  if (editing) {
    return (
      <div className="rounded-lg px-4 py-2.5 pill-hover shadow-sm flex items-center gap-2">
        <input
          maxLength={200}
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") commitRename();
            if (e.key === "Escape") {
              setName(project.name);
              setEditing(false);
            }
          }}
          onBlur={commitRename}
          className="field px-2 py-0.5 flex-1 min-w-0 text-sm font-bold"
        />
        <button
          type="button"
          onClick={commitRename}
          className="text-xs text-soft hover:text-main cursor-pointer shrink-0"
        >
          Save
        </button>
      </div>
    );
  }

  return (
    <div
      className={`group rounded-lg px-4 py-3 transition-colors ${
        selected ? "pill-hover shadow-sm" : "pill pill-hover"
      } ${finished ? "opacity-70" : ""}`}
    >
      <div className="flex items-center gap-2">
        {confirming ? (
          <>
            <span className="text-sm text-main flex-1">
              Delete “{project.name}” and its {project.tasks.length} tasks?
            </span>
            <button
              type="button"
              onClick={onDelete}
              className="text-xs text-danger hover:underline font-semibold cursor-pointer shrink-0"
            >
              Delete
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="text-xs text-soft hover:text-main cursor-pointer shrink-0"
            >
              Keep
            </button>
          </>
        ) : (
          <>
            {dragHandle && (
              <button
                {...dragHandle}
                type="button"
                title="Drag to reorder"
                aria-label={`Drag to reorder ${project.name}`}
                className="-ml-2 -mr-1 shrink-0 cursor-grab active:cursor-grabbing text-faint hover:text-soft touch-none opacity-0 group-hover:opacity-100 focus:opacity-100 pointer-coarse:opacity-100 transition-opacity"
              >
                <GripIcon />
              </button>
            )}
            <button
              onClick={onSelect}
              type="button"
              className="flex-1 flex justify-between items-center font-bold text-md cursor-pointer transition-colors text-left"
            >
              <span className="flex items-center gap-1.5">
                {project.color && (
                  <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${PROJECT_COLORS[project.color]}`}
                  />
                )}
                {project.name}
              </span>
              <span className="flex items-center gap-1.5 text-sm text-soft font-normal whitespace-nowrap shrink-0">
                {project.pinned && <span className="text-xs">📌</span>}
                {project.dueDate && (
                  <span className="text-xs" title="Due date">
                    {formatDue(project.dueDate)} ·
                  </span>
                )}
                {total > 0 ? `${doneCount}/${total} done` : "No tasks"}
                {selected && <Chevron open={false} />}
              </span>
            </button>
            <Popover
              align="right"
              panelClassName="w-56"
              button={({ toggle, open }) => (
                <button
                  type="button"
                  onClick={toggle}
                  title="Project actions"
                  aria-label={`Actions for ${project.name}`}
                  className={`text-soft hover:text-main cursor-pointer text-sm px-1 shrink-0 transition-opacity ${
                    open
                      ? "opacity-100"
                      : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
                  }`}
                >
                  ⋯
                </button>
              )}
            >
              {({ close }) => (
                <div className="flex flex-col">
                  <button
                    type="button"
                    className="text-left px-2 py-1.5 text-sm rounded hover:pill cursor-pointer"
                    onClick={() => {
                      setName(project.name);
                      setEditing(true);
                      close();
                    }}
                  >
                    ✎ Edit
                  </button>
                  <button
                    type="button"
                    className="text-left px-2 py-1.5 text-sm rounded hover:pill cursor-pointer"
                    onClick={() => {
                      onPin();
                      close();
                    }}
                  >
                    {project.pinned ? "📌 Unpin" : "📌 Pin to top"}
                  </button>
                  <button
                    type="button"
                    className="text-left px-2 py-1.5 text-sm rounded hover:pill cursor-pointer"
                    onClick={() => {
                      onFinish();
                      close();
                    }}
                  >
                    {finished ? "↺ Reopen project" : "✓ Mark finished"}
                  </button>
                  <div className="px-2 py-1.5">
                    <p className="text-[10px] font-semibold text-faint uppercase tracking-wide mb-1.5">
                      Color
                    </p>
                    <div className="flex items-center gap-2">
                      {Object.entries(PROJECT_COLORS).map(([id, dot]) => (
                        <button
                          key={id}
                          type="button"
                          title={id}
                          onClick={() => {
                            onColor(project.color === id ? null : id);
                            close();
                          }}
                          className={`w-6 h-6 rounded-full cursor-pointer transition-transform hover:scale-110 ${dot} ${
                            project.color === id
                              ? "ring-2 ring-offset-1 ring-(--btn-bottom)"
                              : "opacity-60 hover:opacity-100"
                          }`}
                        />
                      ))}
                      {project.color && (
                        <button
                          type="button"
                          title="No color"
                          onClick={() => {
                            onColor(null);
                            close();
                          }}
                          className="w-6 h-6 rounded-full chip text-xs text-soft hover:text-main cursor-pointer flex items-center justify-center ml-1"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="text-left px-2 py-1.5 text-sm rounded hover:pill cursor-pointer text-soft"
                    onClick={() => {
                      setConfirming(true);
                      close();
                    }}
                  >
                    ✕ Delete
                  </button>
                </div>
              )}
            </Popover>
          </>
        )}
      </div>
      {/* progress: share of tasks done */}
      {!confirming && total > 0 && (
        <div
          className="mt-2 h-1 rounded-full bg-(--field-border) overflow-hidden"
          role="progressbar"
          aria-label={`${project.name}: ${doneCount} of ${total} tasks done`}
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={doneCount}
        >
          <div
            className="h-full rounded-full bg-(--btn-bottom) transition-[width] duration-300"
            style={{ width: `${(doneCount / total) * 100}%` }}
          />
        </div>
      )}
    </div>
  );
}

// one draggable project; translate-only so rows don't stretch as they shuffle
function SortableProject({ project, renderRow }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: project.id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={isDragging ? "relative z-10" : ""}
    >
      {renderRow(project, { ...attributes, ...listeners })}
    </div>
  );
}

// a group of projects (pinned, the rest, or finished) reordered by dragging
// its rows' grips; a drag stays inside its group (pin or finish to move
// between them). onReorder(next) gets the group in its new order
function SortableProjectList({ projects, onReorder, renderRow }) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const onDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    const from = projects.findIndex((p) => p.id === active.id);
    const to = projects.findIndex((p) => p.id === over.id);
    if (from !== -1 && to !== -1) onReorder(arrayMove(projects, from, to));
  };
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
    >
      <SortableContext
        items={projects.map((p) => p.id)}
        strategy={verticalListSortingStrategy}
      >
        {projects.map((project) => (
          <SortableProject
            key={project.id}
            project={project}
            renderRow={renderRow}
          />
        ))}
      </SortableContext>
    </DndContext>
  );
}

export default function Projects({
  projects,
  setProjects,
  tasks,
  setTasks,
  setProgress,
}) {
  const [newProjectName, setNewProjectName] = useState("");
  // ?id= (from the Hub's long-term goals) opens that project; it may not
  // have loaded yet, and shows as soon as it does
  const [params] = useSearchParams();
  const [selectedId, setSelectedId] = useState(
    () => Number(params.get("id")) || null,
  );
  const { isFinished, toggleFinished, forget } = useFinishedProjects();
  const [showFinished, setShowFinished] = useState(false);
  const { sortProjects, saveOrder } = useProjectOrder();

  const addProject = () => {
    const name = newProjectName.trim();
    if (!name) return;
    setProjects([...projects, { id: newId(), name, tasks: [] }]);
    setNewProjectName("");
  };

  const renameProject = (id, name) => {
    if (!name.trim()) return;
    setProjects(
      projects.map((p) => (p.id === id ? { ...p, name: name.trim() } : p)),
    );
  };

  const removeProject = (id) => {
    setProjects(projects.filter((p) => p.id !== id));
    forget(id);
    if (selectedId === id) setSelectedId(null);
  };

  const patchProject = (id, changes) => {
    setProjects(projects.map((p) => (p.id === id ? { ...p, ...changes } : p)));
  };

  // the dragged order first; then pinned projects float to the top, keeping
  // that order, and finished ones go to their own collapsed section below
  const ordered = sortProjects(projects);
  const sortedProjects = [
    ...ordered.filter((p) => p.pinned),
    ...ordered.filter((p) => !p.pinned),
  ];
  const activeProjects = sortedProjects.filter((p) => !isFinished(p.id));
  const pinnedActive = activeProjects.filter((p) => p.pinned);
  const unpinnedActive = activeProjects.filter((p) => !p.pinned);
  const finishedProjects = sortedProjects.filter((p) => isFinished(p.id));

  // a group was dragged into a new order: its members take each other's
  // places in the full saved order, everything else stays put
  const reorderGroup = (group, next) => {
    const inGroup = new Set(group.map((p) => p.id));
    let i = 0;
    saveOrder(ordered.map((p) => (inGroup.has(p.id) ? next[i++] : p).id));
  };
  const renderList = (group) => (
    <SortableProjectList
      projects={group}
      onReorder={(next) => reorderGroup(group, next)}
      renderRow={renderRow}
    />
  );

  const renderRow = (project, dragHandle) => (
    <ProjectRow
      key={project.id}
      project={project}
      selected={selectedId === project.id}
      finished={isFinished(project.id)}
      onSelect={() => toggleSelected(project.id)}
      onRename={(name) => renameProject(project.id, name)}
      onDelete={() => removeProject(project.id)}
      onPin={() => patchProject(project.id, { pinned: !project.pinned })}
      onColor={(color) => patchProject(project.id, { color })}
      onFinish={() => toggleFinished(project.id)}
      dragHandle={dragHandle}
    />
  );

  const toggleSelected = (id) => {
    setSelectedId((prev) => (prev === id ? null : id));
  };
  const selectedProject = projects.find((p) => p.id === selectedId);

  return (
    <div className="py-8 px-4">
      <PageTitle subtitle="Longer-running efforts with their own task lists.">
        Projects
      </PageTitle>

      <div className="mx-auto max-w-6xl px-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 card min-h-[60vh]">
          {/* Left: project list. on phones it gives way to the open project */}
          <div
            className={`p-6 border-b sm:border-b-0 sm:border-r border-(--card-border) ${
              selectedProject ? "hidden sm:block" : ""
            }`}
          >
            <div className="flex gap-2 mb-6">
              <input
                maxLength={200}
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addProject()}
                placeholder="New project name"
                className="field px-2 py-1 flex-1 min-w-0 text-sm"
              />
              <button
                onClick={addProject}
                type="button"
                className="button px-3 py-1 rounded text-sm cursor-pointer whitespace-nowrap shrink-0"
              >
                Add Project
              </button>
            </div>

            {/* capped height: long lists scroll here instead of stretching the page */}
            <div className="flex flex-col gap-2 max-h-[60vh] overflow-y-auto -mx-1 px-1 py-1">
              {renderList(pinnedActive)}
              {renderList(unpinnedActive)}

              {projects.length === 0 && (
                <p className="text-sm text-soft italic text-center py-8">
                  No projects yet. Add one above to get started.
                </p>
              )}
              {projects.length > 0 && activeProjects.length === 0 && (
                <p className="text-sm text-soft italic text-center py-4">
                  Everything's finished. Add a new project above.
                </p>
              )}

              {finishedProjects.length > 0 && (
                <div className="mt-3 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => setShowFinished((s) => !s)}
                    aria-expanded={showFinished}
                    className="flex items-center gap-2 font-semibold text-xs text-soft uppercase tracking-wide cursor-pointer"
                  >
                    <Chevron open={showFinished} />
                    Finished
                    <span className="text-faint font-normal normal-case tracking-normal">
                      ({finishedProjects.length})
                    </span>
                  </button>
                  {showFinished && renderList(finishedProjects)}
                </div>
              )}
            </div>
          </div>

          {/* Right: details for the selected project */}
          <div
            className={`sm:col-span-2 p-6 ${selectedProject ? "" : "hidden sm:block"}`}
          >
            {selectedProject && (
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="sm:hidden mb-4 text-sm text-soft hover:text-main cursor-pointer"
              >
                ← Projects
              </button>
            )}
            {selectedProject ? (
              // keyed: open panels (due date, Done) reset per project
              <ProjectDetail
                key={selectedProject.id}
                project={selectedProject}
                setProjects={setProjects}
                allProjects={projects}
                tasks={tasks}
                setTasks={setTasks}
                setProgress={setProgress}
              />
            ) : (
              <p className="text-sm text-soft italic text-center py-8">
                Select a project to see its details.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
