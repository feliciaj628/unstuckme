// the Hub's "Current focus" (pinned goal) is just a task id in localStorage,
// so other pages (bingo…) can pin a goal without the Hub being mounted
const FOCUS_KEY = "currentFocus";

export function loadFocus() {
  try {
    const saved = JSON.parse(localStorage.getItem(FOCUS_KEY));
    if (saved) return saved.taskId;
    // migrate the old daily-scoped key
    const legacy = JSON.parse(localStorage.getItem("dailyFocus"));
    if (legacy) return legacy.taskId;
  } catch {
    /* fall through */
  }
  return null;
}

export function saveFocus(taskId) {
  if (taskId == null) {
    localStorage.removeItem(FOCUS_KEY);
  } else {
    localStorage.setItem(FOCUS_KEY, JSON.stringify({ taskId }));
  }
}
