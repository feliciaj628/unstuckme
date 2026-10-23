import { useState } from "react";
import TodayGoals from "./TodayGoals";
import CompletedGoals from "./CompletedGoals";
import GoalAddBar from "./GoalAddBar";
import CategorySection from "./CategorySection";
import Chevron from "../ui/Chevron";
import { localDateKey } from "../../utils/dates";
import { removeCompletion } from "../../utils/progress";
import Popover from "../ui/Popover";
import { useCategories } from "../../providers/categories";
import { useToday } from "../../utils/useToday";

// view settings popover - rendered in the widget header via Hub's actions slot
export function ListViewActions({ groupBy, setGroupBy, layout, setLayout }) {
  return (
    <Popover
      align="right"
      button={({ toggle }) => (
        <button
          type="button"
          onClick={toggle}
          className="pill pill-hover text-soft px-3 py-1.5 rounded-full text-xs cursor-pointer"
        >
          ⚙ View
        </button>
      )}
      panelClassName="w-44"
    >
      <div className="flex flex-col gap-3">
        <div>
          <p className="text-xs font-semibold text-faint uppercase mb-1.5">
            Group by
          </p>
          {[
            { id: "category", label: "Category" },
            { id: "priority", label: "Priority" },
            { id: "difficulty", label: "Difficulty" },
            { id: "none", label: "No groups" },
          ].map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => {
                setGroupBy(v.id);
                localStorage.setItem("listGroupBy", v.id);
              }}
              className={`block w-full text-left px-2 py-1 rounded text-sm cursor-pointer ${
                groupBy === v.id
                  ? "pill font-bold text-main"
                  : "text-soft hover:pill"
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
        <div>
          <p className="text-xs font-semibold text-faint uppercase mb-1.5">
            Layout
          </p>
          <div className="flex gap-1 pill rounded-full p-0.5">
            {[
              { id: "stacked", label: "☰ List" },
              { id: "columns", label: "▦ Columns" },
            ].map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => {
                  setLayout(v.id);
                  localStorage.setItem("listLayout", v.id);
                }}
                className={`flex-1 px-3 py-0.5 rounded-full text-xs cursor-pointer transition-colors ${
                  layout === v.id
                    ? "button"
                    : "text-soft hover:text-main"
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Popover>
  );
}

export default function TodayGoalsList({
  tasks,
  setTasks,
  setProgress,
  addGoal,
  focusId,
  setFocus,
  pendingConfirmID,
  requestComplete,
  confirmComplete,
  cancelComplete,
  groupBy,
  layout,
  pinArmed,
  onPinChange,
  addInputRef,
  onUncomplete,
  projects,
  profile,
}) {
  const { categories } = useCategories();
  // Calm Mode opens with Goals and Completed folded, so adding a goal doesn't
  // mean facing the whole list. Hub remounts this per layout profile
  const [collapsedCategories, setCollapsedCategories] = useState(() =>
    profile === "calm"
      ? { "section-goals": true, "section-completed": true }
      : { "section-completed": true },
  );

  const updateTask = (taskId, changes) => {
    setTasks(tasks.map((t) => (t.id === taskId ? { ...t, ...changes } : t)));
  };

  const removeSticker = (category, completedAt) => {
    setProgress((prev) =>
      removeCompletion(prev, category, categories, completedAt),
    );
  };

  const removeTask = (id) => {
    const task = tasks.find((t) => t.id === id);
    if (task.done && task.completedAt) {
      removeSticker(task.category, task.completedAt);
    }
    setTasks(tasks.filter((t) => t.id !== id));
  };

  const toggleCategory = (key) => {
    setCollapsedCategories((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const sharedProps = {
    collapsedCategories,
    toggleCategory,
    pendingConfirmID,
    requestComplete,
    confirmComplete,
    cancelComplete,
    removeTask,
    updateTask,
    focusId,
    setFocus,
    nameClass: "text-sm", // hub rows read tighter than the projects page
    onUncomplete,
  };

  const todayKey = localDateKey(useToday());
  // deferred past today (or until today - those surface as active anyway)
  const todayTasks = tasks.filter(
    (t) => t.done || !t.deferredUntil || t.deferredUntil <= todayKey,
  );
  const upcomingTasks = tasks
    .filter((t) => !t.done && t.deferredUntil && t.deferredUntil > todayKey)
    .sort((a, b) => a.deferredUntil.localeCompare(b.deferredUntil));
  const upcomingCollapsed = collapsedCategories["section-upcoming"];

  // body only - SortableWidget draws the card + header around this
  return (
    <div>
      <GoalAddBar
        onAdd={addGoal}
        pinArmed={pinArmed}
        onPinChange={onPinChange}
        inputRef={addInputRef}
        projects={projects}
      />
      <TodayGoals
        tasks={todayTasks}
        layout={layout}
        groupBy={groupBy}
        {...sharedProps}
      />
      <CompletedGoals tasks={tasks} {...sharedProps} />

      {upcomingTasks.length > 0 && (
        <div className="mt-6">
          <button
            onClick={() => toggleCategory("section-upcoming")}
            type="button"
            className="flex items-center gap-2 font-bold text-md text-soft mb-3 cursor-pointer"
          >
            <Chevron open={!upcomingCollapsed} />
            Coming up
            <span className="text-sm font-normal">
              ({upcomingTasks.length})
            </span>
          </button>
          {!upcomingCollapsed && (
            <CategorySection
              tasks={upcomingTasks}
              groupBy="none"
              collapsedCategories={collapsedCategories}
              toggleCategory={toggleCategory}
              {...sharedProps}
            />
          )}
        </div>
      )}
    </div>
  );
}
