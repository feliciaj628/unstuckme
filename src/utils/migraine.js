import { localDateKey } from "./dates";

const KEY = "migraineCheck";
// one entry per day, like the energy check; kept short
const KEEP_DAYS = 60;

// levels describe how much the migraine is affecting the day, not pain:
// migraines aren't always headaches
export const MIGRAINE_LEVELS = [
  { id: "none", label: "None", note: "No migraine today." },
  { id: "mild", label: "Mild", note: "Go gently. Take breaks when you need them." },
  { id: "moderate", label: "Moderate", note: "Keep it light. One small thing is plenty." },
  { id: "severe", label: "Severe", note: "Rest comes first. Your tasks can wait." },
];

export const MIGRAINE_SYMPTOMS = [
  { id: "pain", label: "Head pain" },
  { id: "nausea", label: "Nausea" },
  { id: "light", label: "Light sensitivity" },
  { id: "sound", label: "Sound sensitivity" },
  { id: "dizzy", label: "Dizziness" },
  { id: "aura", label: "Aura / vision changes" },
  { id: "fog", label: "Brain fog" },
  { id: "fatigue", label: "Fatigue" },
];

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
  } catch {
    return {};
  }
}

// entries are { level, symptoms: [] }. the first version stored plain
// true/false for "migraine today?"; read those as mild / none
function normalize(entry) {
  if (entry === true) return { level: "mild", symptoms: [] };
  if (entry === false) return { level: "none", symptoms: [] };
  if (!entry || !MIGRAINE_LEVELS.some((l) => l.id === entry.level)) return null;
  const symptoms = Array.isArray(entry.symptoms)
    ? entry.symptoms.filter((s) => MIGRAINE_SYMPTOMS.some((m) => m.id === s))
    : [];
  return { level: entry.level, symptoms };
}

export function loadTodayMigraine() {
  return normalize(load()[localDateKey()]);
}

// null clears today's answer
export function saveTodayMigraine(entry) {
  const all = load();
  const today = localDateKey();
  if (entry) all[today] = entry;
  else delete all[today];
  const keys = Object.keys(all).sort();
  while (keys.length > KEEP_DAYS) delete all[keys.shift()];
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* private mode etc. */
  }
}
