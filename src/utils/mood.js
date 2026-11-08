import { localDateKey } from "./dates";
import { CHECKIN_EVENT } from "./energy";

const KEY = "moodCheck";
// one entry per day, like the energy and migraine checks; kept short
const KEEP_DAYS = 60;

// no mood is "wrong"
export const MOOD_LEVELS = [
  { id: "awful", icon: "😞", label: "Rough" },
  { id: "low", icon: "😕", label: "Low" },
  { id: "okay", icon: "😐", label: "Okay" },
  { id: "good", icon: "🙂", label: "Good" },
  { id: "great", icon: "😄", label: "Great" },
];

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return saved && typeof saved === "object" && !Array.isArray(saved)
      ? saved
      : {};
  } catch {
    return {};
  }
}

export function loadTodayMood() {
  return MOOD_LEVELS.find((l) => l.id === load()[localDateKey()]) || null;
}

// id null clears today's answer
export function saveTodayMood(id) {
  const all = load();
  const today = localDateKey();
  if (id) all[today] = id;
  else delete all[today];
  const keys = Object.keys(all).sort();
  while (keys.length > KEEP_DAYS) delete all[keys.shift()];
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* private mode etc. */
  }
  window.dispatchEvent(new Event(CHECKIN_EVENT));
}
