import { localDateKey } from "./dates";

const KEY = "energyCheck";
// one entry per day: a new day starts unanswered. kept short, it's only
// here so the pick survives reloads
const KEEP_DAYS = 60;

// no level is "better"
export const ENERGY_LEVELS = [
  { id: "empty", icon: "🪫", label: "Running on empty" },
  { id: "low", icon: "🔋", label: "Low" },
  { id: "okay", icon: "🙂", label: "Okay" },
  { id: "good", icon: "⚡", label: "Good" },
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

export function loadTodayEnergy() {
  return ENERGY_LEVELS.find((l) => l.id === load()[localDateKey()]) || null;
}

// id null clears today's answer
export function saveTodayEnergy(id) {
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
  // Today's goals offers "Start small today" after a low check-in
  window.dispatchEvent(new Event(CHECKIN_EVENT));
}

// fired on window when today's energy or mood check-in changes
export const CHECKIN_EVENT = "checkin-changed";
