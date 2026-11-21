import { profileKey } from "./profileState";
import { currentCalm } from "../lib/themes";

// doing column vs glance column. long-term goals lead the doing column as a
// constant reminder and can be dragged across to the other column; the rest
// reorder within their own
export const MAIN = ["goals", "focus", "tasks"];
export const SIDE = ["reminders", "strategies", "challenges", "links"];
// cards on the board (what the column orders hold)
export const BOARD_KEYS = [...MAIN, ...SIDE];
// everything that can be shown or hidden. "quotes" isn't a card: today's
// quote shows under the page title, and its list is edited there too
export const ALL_KEYS = [...BOARD_KEYS, "quotes"];
// Customize panel checkboxes, grouped by purpose. "strip" (stats bar) isn't
// in ALL_KEYS. every key in ALL_KEYS must appear exactly once
export const SECTION_GROUPS = [
  { label: "Top of page", keys: ["strip", "quotes"] },
  { label: "Your goals", keys: ["goals", "focus", "tasks", "reminders"] },
  {
    label: "Saved for you",
    keys: ["strategies", "challenges", "links"],
  },
];
// two columns: only these cross between main and side. three columns: any
// widget goes in any column (see components/hub/useHubColumns)
export const MOVABLE = ["goals"];
// droppable ids for the columns themselves, so a movable widget can land in
// a column with no visible widgets
export const COLUMN_DROP = {
  main: "col-main",
  side: "col-side",
  c1: "col-c1",
  c2: "col-c2",
  c3: "col-c3",
};
// order keys for each multi-column layout, left to right
export const LAYOUT_COLUMNS = {
  two: ["main", "side"],
  three: ["c1", "c2", "c3"],
};
// where widgets start in the three-column layout (all movable after):
// focus and today's list in the wider middle, saved strategies/challenges
// on the left, long-term goals, reminders and links on the right
const THREE_DEFAULTS = {
  c1: ["strategies", "challenges"],
  c2: ["focus", "tasks"],
  c3: ["goals", "reminders", "links"],
};

export const LABELS = {
  goals: "Long-term goals",
  focus: "Current focus",
  tasks: "Today's goals",
  strategies: "Favorite strategies",
  challenges: "Favorite challenges",
  links: "Pinned links",
  reminders: "Reminders",
  quotes: "Quote under the title",
};

export const STORAGE_KEY = "hubWidgets";
export const ORDER_KEY = "hubWidgetOrder";
export const COLLAPSED_KEY = "hubCollapsed";
export const STRIP_KEY = "hubStatsBar";

// stats bar: part of each layout. calm hides it by default; anyone who had
// switched calm's old "Hide the stats bar" setting off keeps seeing it
export function loadStrip(profile) {
  const saved = localStorage.getItem(profileKey(STRIP_KEY, profile));
  if (saved === "true" || saved === "false") return saved === "true";
  return profile === "calm" ? currentCalm().options.hideStats === false : true;
}

// Calm Mode has its own saved Hub layout (see utils/profileState). until the
// user customizes it: just the pinned goal and today's list, in one compact
// column (the list's Goals/Completed sections start collapsed too, see
// TodayGoalsList)
const CALM_DEFAULT_WIDGETS = ["focus", "tasks"];

function readJson(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

export function loadCollapsed(profile) {
  const saved = readJson(profileKey(COLLAPSED_KEY, profile));
  if (saved && typeof saved === "object" && !Array.isArray(saved)) {
    return Object.fromEntries(
      Object.entries(saved).filter(([k]) => ALL_KEYS.includes(k)),
    );
  }
  return {};
}

export function loadWidgets(profile) {
  const defaults = Object.fromEntries(
    ALL_KEYS.map((k) => [
      k,
      profile === "calm" ? CALM_DEFAULT_WIDGETS.includes(k) : true,
    ]),
  );
  // saves can name widgets that have since been removed; drop those
  const saved = readJson(profileKey(STORAGE_KEY, profile)) || {};
  for (const k of ALL_KEYS)
    if (typeof saved[k] === "boolean") defaults[k] = saved[k];
  return defaults;
}

// saved as { main, side, single, c1, c2, c3 }: each layout keeps its own
// order, so switching layouts never scrambles another, and a movable widget
// remembers its column. older saves were one flat array, column implied by
// the defaults. widgets added since the order was saved slot in at their
// default position (not the end), so a new widget shows up where it's meant
// to live
export function loadOrder(profile) {
  const saved = readJson(profileKey(ORDER_KEY, profile));
  const placed = (key, col) =>
    Array.isArray(saved?.[col]) && saved[col].includes(key);
  const build = (col, defaults) => {
    const list = Array.isArray(saved)
      ? saved.filter((k) => defaults.includes(k))
      : Array.isArray(saved?.[col])
        ? saved[col].filter((k) => defaults.includes(k) || MOVABLE.includes(k))
        : [];
    if (!saved) return [...defaults];
    defaults.forEach((k, i) => {
      const elsewhere = ["main", "side"].some((c) => c !== col && placed(k, c));
      if (!list.includes(k) && !elsewhere) {
        list.splice(Math.min(i, list.length), 0, k);
      }
    });
    return list;
  };
  const two = { main: build("main", MAIN), side: build("side", SIDE) };
  // first time in one column: the two columns stacked, main first
  const stacked = [...two.main, ...two.side];
  const single = Array.isArray(saved?.single)
    ? [...new Set(saved.single.filter((k) => BOARD_KEYS.includes(k)))]
    : [...stacked];
  stacked.forEach((k, i) => {
    if (!single.includes(k)) single.splice(Math.min(i, single.length), 0, k);
  });
  // three columns: every widget once, anywhere; missing ones (never saved,
  // or new) go to their default column and spot
  const seen = new Set();
  const three = {};
  for (const col of LAYOUT_COLUMNS.three) {
    three[col] = (Array.isArray(saved?.[col]) ? saved[col] : []).filter(
      (k) => BOARD_KEYS.includes(k) && !seen.has(k) && seen.add(k),
    );
  }
  for (const col of LAYOUT_COLUMNS.three) {
    THREE_DEFAULTS[col].forEach((k, i) => {
      if (seen.has(k)) return;
      seen.add(k);
      three[col].splice(Math.min(i, three[col].length), 0, k);
    });
  }
  return { ...two, single, ...three };
}

export const WIDTH_OPTIONS = [
  { id: "compact", label: "Compact", cls: "max-w-3xl" },
  { id: "standard", label: "Standard", cls: "max-w-5xl" },
  { id: "wide", label: "Wide", cls: "max-w-7xl" },
];
export const WIDTH_KEY = "hubWidth";

export function loadWidth(profile) {
  const saved = localStorage.getItem(profileKey(WIDTH_KEY, profile));
  if (WIDTH_OPTIONS.some((o) => o.id === saved)) return saved;
  return profile === "calm" ? "compact" : "standard";
}

export const LAYOUT_OPTIONS = [
  { id: "single", label: "One" },
  { id: "two", label: "Two" },
  { id: "three", label: "Three" },
];
export const LAYOUT_KEY = "hubLayout";

export function loadLayout(profile) {
  const saved = localStorage.getItem(profileKey(LAYOUT_KEY, profile));
  if (LAYOUT_OPTIONS.some((o) => o.id === saved)) return saved;
  return profile === "calm" ? "single" : "two";
}

// gap between Hub cards (and between the stats bar and the first row).
// class names are written out in full so Tailwind generates them. "none"
// joins the cards into one block (no gaps, shared edges; .hub-joined in
// App.css)
export const SPACING_OPTIONS = [
  { id: "none", label: "None", gap: "gap-0", top: "mt-6", joined: true },
  { id: "standard", label: "Small", gap: "gap-3", top: "mt-3" },
  { id: "spacious", label: "Large", gap: "gap-6", top: "mt-6" },
];
export const SPACING_KEY = "hubSpacing";

// default is "none" (one joined block). "tight" was the old 12px gap, now
// "standard"
export function loadSpacing(profile) {
  const saved = localStorage.getItem(profileKey(SPACING_KEY, profile));
  if (saved === "tight") return "standard";
  return SPACING_OPTIONS.some((o) => o.id === saved) ? saved : "none";
}
