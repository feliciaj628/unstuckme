import { DAY_LABELS } from "../../../utils/TaskConstants";
import { localDateKey } from "../../../utils/dates";

// "Tomorrow" / weekday if within a week / short date - shown as a meta chip;
// null once the date has arrived (the task is back in Today)
export function deferredLabel(dateKey) {
  const today = localDateKey();
  if (dateKey <= today) return null;
  const d = new Date(dateKey + "T12:00:00");
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (dateKey === localDateKey(tomorrow)) return "→ tomorrow";
  const diffDays = (d - new Date(today + "T12:00:00")) / 86400000;
  if (diffDays <= 7)
    return `→ ${DAY_LABELS[d.getDay()]} ${d.getDate()}`;
  return `→ ${d.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`;
}
