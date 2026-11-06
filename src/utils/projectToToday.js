// copies a project task - or one of its subtasks - into the shape of a today
// goal (no id; caller assigns). Subtasks fall back to their parent's category
// and priority so the goal still groups/sorts sensibly on the Hub.
export function toTodayGoal(item, parent) {
  return {
    text: item.text,
    category: item.category || parent?.category || "",
    difficulty: item.difficulty || "",
    priority: item.priority || parent?.priority || "",
    timeEstimate: item.timeEstimate || "",
    workMinutes: item.workMinutes || null,
    description: item.description || "",
    subtasks: (item.subtasks || []).map((s) => ({ ...s, done: false })),
  };
}
