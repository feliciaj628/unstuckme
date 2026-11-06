export const CHALLENGES = [
  {
    id: "lightning",
    emoji: "⚡",
    title: "Lightning Round",
    desc: "Knock out as many small tasks as you can. No target, nothing to fail",
    mode: "lightning",
  },
  {
    id: "endurance",
    emoji: "⏱️",
    title: "How Long Can You Work?",
    desc: "Keep working until the timer runs out",
    // countdown -> success when it hits zero
    mode: "countdown",
  },
  {
    id: "speedrun",
    emoji: "🏃",
    title: "Speedrun",
    desc: "Finish as quickly as possible",
    // count-up -> success when you hit Done; records best time
    mode: "countup",
  },
  {
    id: "beatyourself",
    emoji: "📈",
    title: "Beat Yourself",
    desc: "Beat your previous best time",
    mode: "countup",
  },
  {
    id: "smalleststep",
    emoji: "🧩",
    title: "Smallest Step",
    desc: "Make progress without finishing",
    mode: "none",
  },
  {
    id: "combo",
    emoji: "🔥",
    title: "Combo",
    desc: "Complete 3 tiny tasks in a row",
    mode: "none",
  },
];

export const DURATIONS = [5, 10, 20];
export const BEST_KEY = "challengeBest";
export const HISTORY_KEY = "challengeHistory";

export function loadBest() {
  try {
    return JSON.parse(localStorage.getItem(BEST_KEY)) || {};
  } catch {
    return {};
  }
}

export function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
  } catch {
    return [];
  }
}

export function formatTime(secs) {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}
