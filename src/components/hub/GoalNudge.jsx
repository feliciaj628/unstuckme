import { localDateKey } from "../../utils/dates";
import { useToday } from "../../utils/useToday";

// one ongoing long-term goal a day, as a quiet line on the Hub. the pick is
// derived from the date, so it's stable all day, changes at midnight, and
// cycles through every goal in order
export default function GoalNudge({ goals }) {
  const today = useToday();
  if (goals.length === 0) return null;

  const dayNumber = Math.floor(
    Date.parse(`${localDateKey(today)}T00:00:00Z`) / 86400000,
  );
  const goal = goals[dayNumber % goals.length];

  return (
    <p className="text-sm text-soft flex items-center gap-2 min-w-0">
      <span aria-hidden="true">🌱</span>
      <span className="truncate">
        <span className="text-faint">Today, remember:</span>{" "}
        <span className="text-main font-medium">{goal.text}</span>
      </span>
    </p>
  );
}
