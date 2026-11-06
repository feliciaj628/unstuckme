import { localDateKey } from "./dates";

const KEY = "moodCheck";
// one entry per day, like the energy and migraine checks; kept short
const KEEP_DAYS = 60;

// no mood is "wrong": notes meet each one where it is
export const MOOD_LEVELS = [
  { id: "awful", icon: "😞", label: "Rough", note: "That's a hard day. Be gentle with yourself; nothing has to get done." },
  { id: "low", icon: "😕", label: "Low", note: "Go easy. One small thing is plenty." },
  { id: "okay", icon: "😐", label: "Okay", note: "A middle-of-the-road day. Do what feels doable." },
  { id: "good", icon: "🙂", label: "Good", note: "Nice. Ride it, but don't feel you have to fill it." },
  { id: "great", icon: "😄", label: "Great", note: "Love that. Maybe a good day for something you've been putting off." },
];

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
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
}
