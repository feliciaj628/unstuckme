import {
  CATEGORY_COLORS,
  DAY_LABELS,
  todayLabel,
} from "../../utils/TaskConstants";
import { useCategories } from "../../providers/categories";

// the week resets on Monday, so the grid runs Mon→Sun like the stats bar
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

export default function WeekGrid({ progress }) {
  const { emojiFor } = useCategories();
  const today = todayLabel();

  return (
    <div className="grid grid-cols-7 gap-2">
      {WEEK_ORDER.map((i) => DAY_LABELS[i]).map((day) => (
        <div
          key={day}
          className={`border rounded p-1 text-center text-sm ${
            day === today
              ? "border-(--btn-base) panel shadow-xl"
              : "border-(--field-border-lite) pill shadow-sm"
          }`}
        >
          <div className="text-soft mb-1">{day}</div>
          <div className="min-h-[3.5rem] flex flex-wrap justify-center content-start gap-x-1 gap-y-1 pb-2 px-1">
            {Object.entries(progress.days[day] || {}).map(
              ([category, count]) => (
                <span
                  key={category}
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${CATEGORY_COLORS[category] || "chip text-soft"}`}
                  title={`${category}: ${count}`}
                >
                  {emojiFor(category)}
                  {count > 1 && <span className="font-bold">×{count}</span>}
                </span>
              ),
            )}
            {Object.keys(progress.days[day] || {}).length === 0 && (
              <span className="text-faint">·</span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
