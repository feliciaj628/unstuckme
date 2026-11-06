import CategorySection from "./CategorySection";
import Chevron from "../ui/Chevron";
import { useCalm, calmFlag } from "../../providers/calm";
import { isOnDay } from "../../utils/taskLog";
import { useToday } from "../../utils/useToday";

export default function CompletedGoals({
  tasks,
  collapsedCategories,
  toggleCategory,
  ...rest
}) {
  // only today's completions: older ones stay saved (task history, Progress)
  // but drop off the list when the day rolls over
  const today = useToday();
  const completedTasks = tasks.filter(
    (t) => t.done && t.completedAt && isOnDay(t.completedAt, today),
  );
  const hideNumbers = calmFlag(useCalm(), "hideNumbers");
  const isCollapsed = collapsedCategories["section-completed"];
  return (
    <div className="mt-8">
      <button
        onClick={() => toggleCategory("section-completed")}
        type="button"
        className="flex items-center gap-2 font-semibold text-xs text-soft uppercase tracking-wide mb-3 cursor-pointer"
      >
        <Chevron open={!isCollapsed} />
        Completed today
        {!hideNumbers && (
          <span className="text-faint font-normal normal-case tracking-normal">
            ({completedTasks.length})
          </span>
        )}
      </button>

      <div>
        {!isCollapsed &&
          (completedTasks.length === 0 ? (
            <p className="text-sm text-soft italic py-6 pl-5">
              Nothing completed today yet. Check a goal off to see it here.
            </p>
          ) : (
            <div>
              <CategorySection
                tasks={completedTasks}
                groupBy="none"
                collapsedCategories={collapsedCategories}
                toggleCategory={toggleCategory}
                {...rest}
              />
            </div>
          ))}
      </div>
    </div>
  );
}
