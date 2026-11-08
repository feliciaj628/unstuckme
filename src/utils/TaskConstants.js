export const CATEGORIES = ["Work", "Health", "Home", "Personal"];
export const DIFFICULTIES = ["Easy", "Medium", "Hard"];
export const PRIORITIES = ["Low", "Medium", "High"];

export const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function todayLabel() {
  return DAY_LABELS[new Date().getDay()];
}

export const CATEGORY_EMOJIS = {
  // rough-day ladder wins (utils/roughDay); not a pickable category
  Care: "🌱",
  Work: "💼",
  Health: "🏃",
  Home: "🏠",
  Personal: "🌱",
  Uncategorized: "📌",
};

export const PRIORITY_EMOJIS = {
  Low: "🌱",
  Medium: "⚡",
  High: "🔥",
};

export const CATEGORY_COLORS = {
  Work: "bg-blue-100 text-blue-700",
  Health: "bg-green-100 text-green-700",
  Home: "bg-yellow-100 text-yellow-700",
  Personal: "bg-purple-100 text-purple-700",
};

// utils/taskConstants.js
