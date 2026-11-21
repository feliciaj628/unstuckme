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
import { newId } from "../utils/ids";
import { useFinishedProjects } from "../utils/finishedProjects";
import { useProjectOrder } from "../utils/projectOrder";
import {
  forgetProjectSections,
  sectionsOf,
  setProjectSections,
} from "../utils/projectSections";
import { forgetProjectNotes } from "../utils/projectNotes";
import { forgetAutoAdd } from "../utils/goalAutoAdd";
import {
  projectFromTemplate,
  useProjectTemplates,
} from "../utils/projectTemplates";

// project accent colors: the color picker's swatches, and (as stroke) the
// sidebar row's progress ring. class names written out so Tailwind sees them
const PROJECT_COLORS = {
  red: "bg-red-400",
  orange: "bg-orange-400",
  yellow: "bg-yellow-400",
  green: "bg-green-400",
  blue: "bg-blue-400",
  violet: "bg-violet-400",
};
const PROJECT_STROKES = {
  red: "stroke-red-400",
  orange: "stroke-orange-400",
  yellow: "stroke-yellow-400",
  green: "stroke-green-400",
  blue: "stroke-blue-400",
  violet: "stroke-violet-400",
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
  // saves its sections + open tasks as a template named after it
  onSaveTemplate,
  // attributes+listeners from SortableProjectList: shows the drag grip
  dragHandle,
}) {
  const total = project.tasks.length;
  const doneCount = project.tasks.filter((t) => t.done).length;
  const [editing, setEditing] = useState(false);
  // the menu stays open to show "✓ Saved as template"
  const [savedTemplate, setSavedTemplate] = useState(false);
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
      className={`group rounded-lg px-3 py-2 transition-colors ${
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
              className="flex-1 min-w-0 flex items-center gap-2 text-sm font-semibold text-main cursor-pointer text-left"
            >
              {/* one circle: progress, drawn in the project's color */}
              <ProgressRing
                done={doneCount}
                total={total}
                label={project.name}
                color={project.color}
              />
              <span className="flex-1 min-w-0 truncate">{project.name}</span>
              {project.pinned && (
                <span className="text-xs shrink-0" title="Pinned">
                  📌
                </span>
              )}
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
                      onSaveTemplate();
                      setSavedTemplate(true);
                    }}
                  >
                    {savedTemplate
                      ? "✓ Saved as template"
                      : "⧉ Save as template"}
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
    </div>
  );
}

// a tiny ring for a sidebar row: how much of the project is done, filled in
// the project's color (the theme's accent when it has none)
function ProgressRing({ done, total, label, color }) {
  const r = 6;
  const circumference = 2 * Math.PI * r;
  const share = total ? done / total : 0;
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      role="img"
      aria-label={`${label}: ${done} of ${total} tasks done`}
      className="shrink-0"
    >
      <title>{total ? `${done}/${total} done` : "No tasks"}</title>
      <circle
        cx="8"
        cy="8"
        r={r}
        fill="none"
        stroke="var(--field-border)"
        strokeWidth="2"
      />
      {done > 0 && (
        <circle
          cx="8"
          cy="8"
          r={r}
          fill="none"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - share)}
          transform="rotate(-90 8 8)"
          className={`transition-[stroke-dashoffset] duration-300 ${
            PROJECT_STROKES[color] || "stroke-(--btn-bottom)"
          }`}
        />
      )}
    </svg>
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

  // "+ New project" opens the name box; Enter adds, Esc or an empty blur
  // closes it. with templates saved, it can start from one (its sections
  // and tasks, fresh)
  const [addingProject, setAddingProject] = useState(false);
  const {
    templates,
    save: saveTemplate,
    remove: removeTemplate,
  } = useProjectTemplates();
  const [templateId, setTemplateId] = useState(null);
  const chosenTemplate = templates.find((t) => t.id === templateId);
  const closeNewProject = () => {
    setNewProjectName("");
    setTemplateId(null);
    setAddingProject(false);
  };
  const addProject = () => {
    const name = newProjectName.trim();
    if (!name) return;
    if (chosenTemplate) {
      const project = projectFromTemplate(chosenTemplate, name);
      setProjectSections(project.id, chosenTemplate.sections);
      setProjects([...projects, project]);
    } else {
      setProjects([...projects, { id: newId(), name, tasks: [] }]);
    }
    closeNewProject();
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
    forgetProjectSections(id);
    forgetProjectNotes(id);
    forgetAutoAdd(id);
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
      onSaveTemplate={() =>
        saveTemplate(
          project.name,
          project,
          sectionsOf(project.id, project.tasks),
        )
      }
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
        <div className="grid grid-cols-1 sm:grid-cols-[15rem_minmax(0,1fr)] lg:grid-cols-[17rem_minmax(0,1fr)] card min-h-[60vh]">
          {/* Left: project list. on phones it gives way to the open project */}
          <div
            className={`p-4 border-b sm:border-b-0 sm:border-r border-(--card-border) ${
              selectedProject ? "hidden sm:block" : ""
            }`}
          >
            <div className="mb-3">
              {addingProject ? (
                <div className="flex flex-col gap-2">
                  <input
                    autoFocus
                    maxLength={200}
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") addProject();
                      if (e.key === "Escape") closeNewProject();
                    }}
                    onBlur={() => !newProjectName.trim() && closeNewProject()}
                    placeholder="Project name, then Enter"
                    aria-label="New project name"
                    className="field w-full px-3 py-1.5 text-sm"
                  />
                  {/* mousedown keeps the name box focused, so it doesn't
                      close on blur before the click lands */}
                  {templates.length > 0 && (
                    <div
                      className="flex flex-wrap items-center gap-1.5"
                      onMouseDown={(e) => e.preventDefault()}
                    >
                      <span className="text-xs text-faint">Start from:</span>
                      {[{ id: null, name: "Blank" }, ...templates].map((t) => (
                        <span
                          key={t.id ?? "blank"}
                          className={`inline-flex items-center rounded-full text-xs ${
                            templateId === t.id
                              ? "pill font-semibold text-main"
                              : "chip text-soft"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setTemplateId(t.id)}
                            aria-pressed={templateId === t.id}
                            className="px-2.5 py-0.5 cursor-pointer"
                          >
                            {t.name}
                          </button>
                          {t.id && (
                            <button
                              type="button"
                              onClick={() => {
                                if (templateId === t.id) setTemplateId(null);
                                removeTemplate(t.id);
                              }}
                              aria-label={`Delete template ${t.name}`}
                              title="Delete template"
                              className="pr-2 text-faint hover:text-soft cursor-pointer"
                            >
                              ✕
                            </button>
                          )}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingProject(true)}
                  className="w-full text-left text-sm text-soft hover:text-main rounded-lg px-3 py-1.5 border border-dashed border-(--field-border) hover:border-(--btn-bottom) cursor-pointer transition-colors"
                >
                  + New project
                </button>
              )}
            </div>

            {/* capped height: long lists scroll here instead of stretching the page */}
            <div className="flex flex-col gap-2 max-h-[60vh] overflow-y-auto -mx-1 px-1 py-1">
              {renderList(pinnedActive)}
              {renderList(unpinnedActive)}

              {projects.length === 0 && (
                <p className="text-sm text-soft italic text-center py-8">
                  No projects yet. Start one with + New project.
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
            className={`p-6 min-w-0 ${selectedProject ? "" : "hidden sm:block"}`}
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
