import CategorySection from "./CategorySection";
import Chevron from "../ui/Chevron";
import { useState } from "react";
import { useCalm, calmFlag } from "../../providers/calm";

export default function TodayGoals({
  tasks,
  collapsedCategories,
  toggleCategory,
  layout = "stacked",
  groupBy = "category",
  ...rest
}) {
  const [expanded, setExpanded] = useState(false);
  const calm = useCalm();
  const hideNumbers = calmFlag(calm, "hideNumbers");
  const limitList = calmFlag(calm, "limitList");
  const focusMode = calmFlag(calm, "focusMode");
  const activeTasks = tasks.filter((t) => !t.done);
  // calm focusMode: only the pinned goal shows while it's active;
  // falls back to the normal list when nothing (or a done task) is pinned
  const focusTask = focusMode
    ? activeTasks.find((t) => t.id === rest.focusId)
    : null;
  const filteredTasks = focusTask ? [focusTask] : activeTasks;
  const shownTasks =
    limitList && !expanded ? filteredTasks.slice(0, 3) : filteredTasks;
  const hiddenCount = filteredTasks.length - shownTasks.length;
  const isCollapsed = collapsedCategories["section-goals"];

  return (
    <div>
      <button
        onClick={() => toggleCategory("section-goals")}
        type="button"
        className="flex items-center gap-2 font-semibold text-xs text-soft uppercase tracking-wide mb-3 mt-4 cursor-pointer"
      >
        <Chevron open={!isCollapsed} />
        Goals
        {!hideNumbers && (
          <span className="text-faint font-normal normal-case tracking-normal">
            ({activeTasks.length})
          </span>
        )}
      </button>

      <div>
        {!isCollapsed &&
          (activeTasks.length === 0 ? (
            <p className="text-sm text-soft italic py-6 pl-5">
              No active tasks. Add one above.
            </p>
          ) : (
            <div>
              <CategorySection
                tasks={shownTasks}
                layout={layout}
                groupBy={groupBy}
                collapsedCategories={collapsedCategories}
                toggleCategory={toggleCategory}
                {...rest}
              />
              {hiddenCount > 0 && (
                <button
                  type="button"
                  onClick={() => setExpanded(true)}
                  className="mt-2 text-xs text-soft pill pill-hover rounded-full px-3 py-1 cursor-pointer"
                >
                  + {hiddenCount} more
                </button>
              )}
            </div>
          ))}
      </div>
    </div>
  );
}
