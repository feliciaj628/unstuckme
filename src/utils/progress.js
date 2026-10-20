import { DAY_LABELS } from "./TaskConstants";
import { getWeekKey } from "./dates";

// progress = { weekKey, days: { [weekday]: { [category]: count } } }.
// categories not in the user's list count as "Uncategorized"
const bucket = (category, categories) =>
  categories.includes(category) ? category : "Uncategorized";

export function addCompletion(progress, category, categories, completedAt) {
  const day = DAY_LABELS[new Date(completedAt).getDay()];
  const key = bucket(category, categories);
  const counts = progress.days[day] || {};
  return {
    ...progress,
    days: { ...progress.days, [day]: { ...counts, [key]: (counts[key] || 0) + 1 } },
  };
}

// completions from an earlier week were already reset away, so undoing one
// must not take a count off this week's same weekday
export function removeCompletion(progress, category, categories, completedAt) {
  if (getWeekKey(new Date(completedAt)) !== progress.weekKey) return progress;
  const day = DAY_LABELS[new Date(completedAt).getDay()];
  const key = bucket(category, categories);
  const counts = { ...(progress.days[day] || {}) };
  const next = (counts[key] || 0) - 1;
  if (next > 0) counts[key] = next;
  else delete counts[key];
  return { ...progress, days: { ...progress.days, [day]: counts } };
}
