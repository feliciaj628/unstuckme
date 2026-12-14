import { useSyncExternalStore } from "react";
import { useCategories } from "../providers/categories";
import { addCompletion, removeCompletion } from "./progress";
import { createStore } from "./localStore";
import { localDateKey } from "./dates";
import { useToday } from "./useToday";
import { CHECKIN_EVENT, loadTodayEnergy } from "./energy";
import { loadTodayMood } from "./mood";

// "Rough day": a warm-up ladder (the Start small page) for exhausted or
// burnt-out days. it starts with basic care (water, food, teeth), then a tiny
// reset, then one small real goal, and each step counts as a win ("Care" in
// done today, the week and Progress). today's state lives in localStorage
// (so settings sync carries it); a new day starts blank

// category the ladder's wins are counted under (🌱, utils/TaskConstants)
export const CARE_CATEGORY = "Care";

// stages are shown one at a time; any number of steps (even none) is fine
export const ROUGH_STAGES = [
  {
    id: "reset",
    title: "Reset",
    steps: [
      { id: "shower", text: "Take a shower" },
      { id: "air", text: "Get some fresh air" },
      { id: "meditate", text: "Put on meditation music" },
      { id: "five", text: "Put away 3 things" },
      { id: "surface", text: "Clear one surface" },
      { id: "bed", text: "Make your bed" },
      { id: "tabs", text: "Close old tabs" },
      { id: "notifs", text: "Clear notifications" },
    ],
  },
  {
    id: "basics",
    title: "Basics",
    steps: [
      { id: "water", text: "Drink water" },
      { id: "coffee", text: "Drink coffee" },
      { id: "eat", text: "Eat something" },
      { id: "meds", text: "Take meds" },
      { id: "teeth", text: "Brush your teeth" },
      { id: "wash", text: "Wash your face" },
      { id: "clothes", text: "Fresh clothes" },
    ],
  },
  {
    id: "setup",
    title: "Set up",
    steps: [
      { id: "music", text: "Put on study music" },
      { id: "timer", text: "Set a timer" },
      { id: "light", text: "Get the lighting right" },
      { id: "phone", text: "Put your phone out of reach" },
      { id: "drink", text: "Get a drink nearby" },
      { id: "comfy", text: "Get comfy (blanket, sweater)" },
    ],
  },
  { id: "thing", title: "One small thing" },
];

const STATE_KEY = "roughDay";

const parseState = (raw) => {
  try {
    const saved = JSON.parse(raw);
    return saved && typeof saved === "object" ? saved : null;
  } catch {
    return null;
  }
};
const stateStore = createStore(STATE_KEY, parseState);

// today's blank state. done: { stepId: completedAt } (the time is what
// undoing a step takes back off the week);
// thingId: the goal checked off as the "one small real thing";
// tinyId: a 2-minute version written for it
const blank = (date) => ({
  date,
  done: {},
  thingId: null,
  tinyId: null,
  // the ladder stage being shown (one at a time, the page's pager)
  page: 0,
});

export function useRoughDay() {
  const todayKey = localDateKey(useToday());
  const saved = useSyncExternalStore(stateStore.subscribe, stateStore.read);
  // yesterday's ladder doesn't carry over
  const state =
    saved?.date === todayKey
      ? { ...blank(todayKey), ...saved }
      : blank(todayKey);
  const update = (changes) => stateStore.write({ ...state, ...changes });
  return { state, update };
}

// ticks a ladder step on or off for today. a tick counts as a win under
// "Care" even though it isn't one of the user's categories (otherwise it'd
// land in "Uncategorized"); a quiet tick, no confetti: these are small
// steps, checked in a row
export function useToggleRoughStep(setProgress) {
  const { categories } = useCategories();
  const { state, update } = useRoughDay();
  const buckets = [...categories, CARE_CATEGORY];
  return (step) => {
    const at = state.done[step.id];
    if (at) {
      update({
        done: Object.fromEntries(
          Object.entries(state.done).filter(([id]) => id !== step.id),
        ),
      });
      setProgress((p) => removeCompletion(p, CARE_CATEGORY, buckets, at));
      return;
    }
    const now = new Date().toISOString();
    update({ done: { ...state.done, [step.id]: now } });
    setProgress((p) => addCompletion(p, CARE_CATEGORY, buckets, now));
  };
}

// the person's own take on the ladder, kept across days: used counts how
// often each step got ticked (most-used lead their stage), hidden steps
// are "not for me", custom are steps they wrote ({ id, stage, text })
const STEPS_KEY = "roughDaySteps";
const stepsStore = createStore(STEPS_KEY, parseState);
const EMPTY_PREFS = { used: {}, hidden: [], custom: [] };

export function useRoughSteps() {
  const saved = useSyncExternalStore(stepsStore.subscribe, stepsStore.read);
  const prefs = { ...EMPTY_PREFS, ...saved };
  const write = (changes) => stepsStore.write({ ...prefs, ...changes });

  const allFor = (stage) => [
    ...(stage.steps || []),
    ...prefs.custom
      .filter((c) => c.stage === stage.id)
      .map((c) => ({ ...c, custom: true })),
  ];

  return {
    // most-used first, not counting today's ticks (todayDone), so a step
    // doesn't jump while it's being checked; on a tie the person's own steps
    // lead, then the built-in order (a stable sort)
    ordered: (stage, todayDone = {}) => {
      const uses = (s) => (prefs.used[s.id] || 0) - (todayDone[s.id] ? 1 : 0);
      return allFor(stage)
        .filter((s) => !prefs.hidden.includes(s.id))
        .sort((a, b) => uses(b) - uses(a) || !!b.custom - !!a.custom);
    },
    hiddenFor: (stage) =>
      allFor(stage).filter((s) => prefs.hidden.includes(s.id)),
    countUse: (id, delta) =>
      write({
        used: {
          ...prefs.used,
          [id]: Math.max(0, (prefs.used[id] || 0) + delta),
        },
      }),
    hide: (id) => write({ hidden: [...prefs.hidden, id] }),
    unhide: (id) => write({ hidden: prefs.hidden.filter((h) => h !== id) }),
    addCustom: (stage, text, id) =>
      write({ custom: [...prefs.custom, { id, stage: stage.id, text }] }),
    removeCustom: (id) =>
      write({ custom: prefs.custom.filter((c) => c.id !== id) }),
  };
}

// a low energy or mood check-in today: Today's goals then offers the
// ladder. re-reads when the stats bar saves a check-in (CHECKIN_EVENT)
const LOW_ENERGY = ["empty", "low"];
const LOW_MOOD = ["awful", "low"];
const isLowToday = () =>
  LOW_ENERGY.includes(loadTodayEnergy()?.id) ||
  LOW_MOOD.includes(loadTodayMood()?.id);
const subscribeCheckIn = (listener) => {
  window.addEventListener(CHECKIN_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(CHECKIN_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
};
export function useLowCheckIn() {
  useToday(); // a new day re-reads (yesterday's answer no longer counts)
  return useSyncExternalStore(subscribeCheckIn, isLowToday);
}

const DIFFICULTY_RANK = { Easy: 0, "": 1, Medium: 2, Hard: 3 };

// "30 min", "1h", "1.5 hours" -> minutes; unknown sorts after known
function estimateMinutes(text) {
  const m = /(\d+(?:\.\d+)?)\s*(h|hr|hour|m|min)?/i.exec(text || "");
  if (!m) return Infinity;
  const n = Number(m[1]);
  return /^h/i.test(m[2] || "") ? n * 60 : n;
}

// open goals, easiest first: by difficulty, then time estimate, then list
// order (a stable sort)
export function easiestFirst(tasks) {
  return tasks
    .filter((t) => !t.done)
    .map((t, i) => ({ t, i }))
    .sort(
      (a, b) =>
        (DIFFICULTY_RANK[a.t.difficulty || ""] ?? 1) -
          (DIFFICULTY_RANK[b.t.difficulty || ""] ?? 1) ||
        estimateMinutes(a.t.timeEstimate) - estimateMinutes(b.t.timeEstimate) ||
        a.i - b.i,
    )
    .map(({ t }) => t);
}
