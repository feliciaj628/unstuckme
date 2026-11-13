import { useState } from "react";
import TodayGoals from "./TodayGoals";
import CompletedGoals from "./CompletedGoals";
import GoalAddBar from "./GoalAddBar";
import CategorySection from "./CategorySection";
import Chevron from "../ui/Chevron";
import { localDateKey } from "../../utils/dates";
import { removeCompletion } from "../../utils/progress";
import { roundsOf } from "../../utils/taskLog";
import Popover from "../ui/Popover";
import { useCategories } from "../../providers/categories";
import { useToday } from "../../utils/useToday";
import { useRoughDay } from "../../utils/roughDay";
import RoughDay from "../hub/RoughDay";

// view settings popover - rendered in the widget header via Hub's actions slot
export function ListViewActions({
  groupBy,
  setGroupBy,
  layout,
  setLayout,
  showUpcoming,
  setShowUpcoming,
}) {
  return (
    <Popover
      align="right"
      button={({ toggle }) => (
        <button
          type="button"
          onClick={toggle}
          className="pill pill-hover text-soft px-3 py-1.5 rounded-full text-xs cursor-pointer"
        >
          View ▾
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
                  layout === v.id ? "button" : "text-soft hover:text-main"
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>
        <label className="flex items-center gap-2 px-2 text-sm text-soft cursor-pointer">
          <input
            type="checkbox"
            checked={showUpcoming}
            onChange={(e) => setShowUpcoming(e.target.checked)}
          />
          Show Coming up
        </label>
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
  // 📁 picker: add a linked copy of a project item / is it in Today already
  addFromProject,
  inTodayOf,
  profile,
  showUpcoming,
  onHideUpcoming,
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

  // deleting a finished task takes back every round it logged
  const removeTask = (id) => {
    const task = tasks.find((t) => t.id === id);
    roundsOf(task).forEach((e) => removeSticker(task.category, e.at));
    setTasks(tasks.filter((t) => t.id !== id));
  };

  // a drag reorders one list (a group, or the shown slice); those goals swap
  // among the array slots they already hold, so hidden, done and deferred
  // goals keep their places. array order is the saved order
  const reorderGoals = (reordered) => {
    const ids = new Set(reordered.map((t) => t.id));
    let i = 0;
    setTasks(tasks.map((t) => (ids.has(t.id) ? reordered[i++] : t)));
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

  // rough day (utils/roughDay): while it's on, the ladder leads and the full
  // list folds away until it's unfolded
  const { state: rough, update: updateRough } = useRoughDay();
  const listFolded = rough.on && !rough.showList;
  const openCount = todayTasks.filter((t) => !t.done).length;

  // body only - SortableWidget draws the card + header around this
  return (
    <div>
      {/* the ladder, once started (navbar "Start small", after a low check-in) */}
      {rough.on && (
        <RoughDay
          state={rough}
          update={updateRough}
          tasks={todayTasks}
          confirmComplete={confirmComplete}
          addGoal={addGoal}
          setProgress={setProgress}
        />
      )}
      {rough.on && (
        <button
          type="button"
          onClick={() => updateRough({ showList: !rough.showList })}
          aria-expanded={!listFolded}
          className="flex items-center gap-2 font-semibold text-xs text-soft uppercase tracking-wide mb-3 cursor-pointer"
        >
          <Chevron open={!listFolded} />
          Your full list
          <span className="text-faint font-normal normal-case tracking-normal">
            ({openCount})
          </span>
        </button>
      )}
      {!listFolded && (
        <>
          <GoalAddBar
            onAdd={addGoal}
            pinArmed={pinArmed}
            onPinChange={onPinChange}
            inputRef={addInputRef}
            projects={projects}
            onAddFromProject={addFromProject}
            inTodayOf={inTodayOf}
          />
          <TodayGoals
            tasks={todayTasks}
            layout={layout}
            groupBy={groupBy}
            onReorder={reorderGoals}
            {...sharedProps}
          />
          <CompletedGoals tasks={tasks} {...sharedProps} />
        </>
      )}

      {!listFolded && showUpcoming && upcomingTasks.length > 0 && (
        <div className="mt-8">
          <div className="flex items-center justify-between mb-3">
            <button
              onClick={() => toggleCategory("section-upcoming")}
              type="button"
              aria-expanded={!upcomingCollapsed}
              className="flex items-center gap-2 font-semibold text-xs text-soft uppercase tracking-wide cursor-pointer"
            >
              <Chevron open={!upcomingCollapsed} />
              Coming up
              <span className="text-faint font-normal normal-case tracking-normal">
                ({upcomingTasks.length})
              </span>
            </button>
            <button
              type="button"
              onClick={onHideUpcoming}
              title="Hide Coming up (turn it back on under View ▾)"
              className="text-xs text-faint hover:text-main cursor-pointer"
            >
              Hide
            </button>
          </div>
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
