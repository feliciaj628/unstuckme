import { localDateKey } from "./dates";

const KEY = "energyCheck";
// one entry per day: a new day starts unanswered. kept short, it's only
// here so the pick survives reloads
const KEEP_DAYS = 60;

// no level is "better": notes meet each one where it is
export const ENERGY_LEVELS = [
  {
    id: "empty",
    icon: "🪫",
    label: "Running on empty",
    note: "Rest counts too. One tiny thing is plenty, or nothing at all.",
  },
  {
    id: "low",
    icon: "🔋",
    label: "Low",
    note: "Go easy today. Pick something small and let that be enough.",
  },
  {
    id: "okay",
    icon: "🙂",
    label: "Okay",
    note: "A steady day. Do what feels doable.",
  },
  {
    id: "good",
    icon: "⚡",
    label: "Good",
    note: "Nice. If you want, it's a good day for something you've been putting off.",
  },
];

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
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
}
