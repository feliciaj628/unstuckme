import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import ProjectDetail from "../components/tasks/ProjectDetail";
import Chevron from "../components/ui/Chevron";
import Popover from "../components/ui/Popover";
import PageTitle from "../components/ui/PageTitle";
import { formatDue } from "../utils/goalDates";


// project accent colors - quiet dot beside the name
const PROJECT_COLORS = {
  red: "bg-red-400",
  orange: "bg-orange-400",
  yellow: "bg-yellow-400",
  green: "bg-green-400",
  blue: "bg-blue-400",
  violet: "bg-violet-400",
};

// one project in the sidebar - click to select, hover reveals edit/delete
function ProjectRow({ project, selected, onSelect, onRename, onDelete, onPin, onColor }) {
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
      }`}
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
              className="text-xs text-red-500 hover:text-red-600 font-semibold cursor-pointer shrink-0"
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
            <button
              onClick={onSelect}
              type="button"
              className="flex-1 flex justify-between items-center font-bold text-md cursor-pointer transition-colors text-left"
            >
              <span className="flex items-center gap-1.5">
                {project.color && (
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${PROJECT_COLORS[project.color]}`} />
                )}
                {project.name}
              </span>
              <span className="flex items-center gap-1.5 text-sm text-soft font-normal whitespace-nowrap shrink-0">
                {project.pinned && <span className="text-xs">📌</span>}
                {project.dueDate && (
                  <span className="text-xs" title="Due date">
                    {project.isGoal ? "🎯 " : ""}
                    {formatDue(project.dueDate)} ·
                  </span>
                )}
                {project.tasks.length} tasks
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
                  aria-label="Project actions"
                  className={`text-soft hover:text-main cursor-pointer text-sm px-1 shrink-0 transition-opacity ${
                    open ? "opacity-100" : "opacity-0 group-hover:opacity-100 pointer-coarse:opacity-100"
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
export default function Projects({ projects, setProjects, tasks, setTasks, setProgress }) {
  const [newProjectName, setNewProjectName] = useState("");
  // ?id= (from the Hub's long-term goals) opens that project; it may not
  // have loaded yet, and shows as soon as it does
  const [params] = useSearchParams();
  const [selectedId, setSelectedId] = useState(
    () => Number(params.get("id")) || null,
  );

  const addProject = () => {
    if (!newProjectName.trim()) return;
    setProjects([
      ...projects,
      { id: Date.now(), name: newProjectName, tasks: [] },
    ]);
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
    if (selectedId === id) setSelectedId(null);
  };

  const patchProject = (id, changes) => {
    setProjects(
      projects.map((p) => (p.id === id ? { ...p, ...changes } : p)),
    );
  };

  // pinned projects float to the top, keeping their relative order
  const sortedProjects = [
    ...projects.filter((p) => p.pinned),
    ...projects.filter((p) => !p.pinned),
  ];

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
          {/* Left: project list */}
          <div className="p-6 border-b sm:border-b-0 sm:border-r border-white/60">
            <div className="flex gap-2 mb-6">
              <input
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
              {sortedProjects.map((project) => (
                <ProjectRow
                  key={project.id}
                  project={project}
                  selected={selectedId === project.id}
                  onSelect={() => toggleSelected(project.id)}
                  onRename={(name) => renameProject(project.id, name)}
                  onDelete={() => removeProject(project.id)}
                  onPin={() => patchProject(project.id, { pinned: !project.pinned })}
                  onColor={(color) => patchProject(project.id, { color })}
                />
              ))}

              {projects.length === 0 && (
                <p className="text-sm text-soft italic text-center py-8">
                  No projects yet. Add one above to get started.
                </p>
              )}
            </div>
          </div>

          {/* Right: details for the selected project */}
          <div className="sm:col-span-2 p-6">
            {selectedProject ? (
              <ProjectDetail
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
