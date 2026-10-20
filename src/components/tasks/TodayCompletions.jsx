import { todayLabel } from "../../utils/TaskConstants";
import { useCategories } from "../../providers/categories";

export default function TodayCompletions({ progress, variant = "hub" }) {
  const { emojiFor } = useCategories();
  const todayCounts = progress.days[todayLabel()] || {};
  const totalToday = Object.values(todayCounts).reduce(
    (sum, n) => sum + n,
    0,
  );

  const chips = (
    <div className="flex flex-wrap gap-2">
      {Object.entries(todayCounts).map(([category, count]) => (
        <span
          key={category}
          className="text-sm chip rounded-full px-2 py-1"
        >
          {emojiFor(category)} {category}: {count}
        </span>
      ))}
      {totalToday === 0 && (
        <span className="text-sm text-soft italic">
          Nothing completed yet.
        </span>
      )}
    </div>
  );

  const content = (
    <>
      <p className="text-3xl font-bold mb-2">{totalToday}</p>
      {chips}
    </>
  );

  if (variant === "plain") return content;

  return (
    <div className="card p-6 h-full">
      <h2 className="font-bold text-lg text-main mb-3">
        Today's completions
      </h2>
      {content}
    </div>
  );
}
