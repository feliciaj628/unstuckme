import CategorySection from "./CategorySection";
import Chevron from "../ui/Chevron";
import { useCalm, calmFlag } from "../../providers/calm";
import { useToday } from "../../utils/useToday";

export default function CompletedGoals({
  tasks,
  collapsedCategories,
  toggleCategory,
  ...rest
}) {
  // completed section resets each day: yesterday's done tasks drop off the
  // list (they stay saved, done, with their completedAt timestamp)
  const today = useToday();
  const completedTasks = tasks.filter(
    (t) =>
      t.done &&
      t.completedAt &&
      new Date(t.completedAt).toDateString() === today.toDateString(),
  );
  const hideNumbers = calmFlag(useCalm(), "hideNumbers");
  const isCollapsed = collapsedCategories["section-completed"];
  return (
    <div className="mt-8">
      <button
        onClick={() => toggleCategory("section-completed")}
        type="button"
        className="flex items-center gap-2 font-bold text-md text-main mb-3 cursor-pointer"
      >
        <Chevron open={!isCollapsed} />
        Completed
        {!hideNumbers && (
          <span className="text-sm text-soft font-normal">
            ({completedTasks.length})
          </span>
        )}
      </button>

      <div>
        {!isCollapsed &&
          (completedTasks.length === 0 ? (
            <p className="text-sm text-soft italic py-6 pl-5">
              Nothing completed yet. Check a goal off to see it here.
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
