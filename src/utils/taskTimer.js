import { useEffect, useState, useSyncExternalStore } from "react";

// one task timer at a time, for tasks with "work for" minutes (e.g. "clean
// for 5 minutes"). kept in localStorage with an absolute end time, so it keeps
// counting across pages and reloads.
// state: { taskId, text, durationSec, rounds, endsAt (ms) | null,
//          leftAtStart (s), pausedLeft (s) | null }
export const TIMER_KEY = "taskTimer";

// "5 min", "for 10 minutes", "1 hr", "1h 30m", "45m" -> minutes, else null
export function parseMinutes(str) {
  if (!str) return null;
  const re = /(\d+(?:\.\d+)?)\s*(hours?|hrs?|h|minutes?|mins?|m)(?![a-z])/gi;
  let total = 0;
  for (const [, n, unit] of str.matchAll(re)) {
    total += parseFloat(n) * (unit[0].toLowerCase() === "h" ? 60 : 1);
  }
  return total > 0 && total <= 12 * 60 ? Math.round(total) : null;
}

// "clean for 5 minutes" / "study for 1 hr" -> the time to work on it.
// a bare "45m" without "for" isn't a work session (it reads as an estimate)
export function parseWorkFor(text) {
  const match = text?.match(
    /\bfor\s+((?:\d+(?:\.\d+)?\s*(?:hours?|hrs?|h|minutes?|mins?|m)(?![a-z])\s*(?:and\s+)?)+)/i,
  );
  return match ? parseMinutes(match[1]) : null;
}

// a "Work for (minutes)" form field -> whole minutes, or null when blank
export function toWorkMinutes(value) {
  const n = parseInt(value, 10);
  return n > 0 ? Math.min(n, 720) : null;
}

function read() {
  try {
    const saved = JSON.parse(localStorage.getItem(TIMER_KEY));
    return saved && typeof saved === "object" && saved.taskId != null ? saved : null;
  } catch {
    return null;
  }
}

let state = read();
const listeners = new Set();
function set(next) {
  state = next;
  try {
    if (next) localStorage.setItem(TIMER_KEY, JSON.stringify(next));
    else localStorage.removeItem(TIMER_KEY);
  } catch {
    /* private mode etc. */
  }
  listeners.forEach((l) => l());
}
const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function startTaskTimer(task) {
  const durationSec = task.workMinutes * 60;
  set({
    taskId: task.id,
    text: task.text,
    durationSec,
    rounds: 1,
    endsAt: Date.now() + durationSec * 1000,
    leftAtStart: durationSec,
    pausedLeft: null,
  });
}

// time's up, but the user wants another round of the same length; the
// rounds add up into one logged session
export function keepGoingTaskTimer() {
  if (!state) return;
  set({
    ...state,
    rounds: (state.rounds || 1) + 1,
    endsAt: Date.now() + state.durationSec * 1000,
    leftAtStart: state.durationSec,
    pausedLeft: null,
  });
}

export function pauseTaskTimer() {
  if (!state?.endsAt) return;
  set({
    ...state,
    endsAt: null,
    pausedLeft: Math.max(0, Math.ceil((state.endsAt - Date.now()) / 1000)),
  });
}

export function resumeTaskTimer() {
  if (state?.pausedLeft == null) return;
  set({
    ...state,
    endsAt: Date.now() + state.pausedLeft * 1000,
    leftAtStart: state.pausedLeft,
    pausedLeft: null,
  });
}

export function stopTaskTimer() {
  set(null);
}

// the live timer plus seconds left, re-rendering once a second while running.
// status: "running" | "paused" | "finished"
export function useTaskTimer() {
  const timer = useSyncExternalStore(subscribe, () => state);
  const [now, setNow] = useState(() => Date.now());
  const running = !!timer?.endsAt;
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [running]);
  if (!timer) return null;
  // `now` can trail a freshly (re)started timer by up to a tick; never show
  // more than was left when it started
  const left = running
    ? Math.min(
        timer.leftAtStart ?? timer.durationSec,
        Math.max(0, Math.ceil((timer.endsAt - now) / 1000)),
      )
    : timer.pausedLeft;
  const status = !running ? "paused" : left === 0 ? "finished" : "running";
  // full rounds run so far, for logging when the user is done
  const workedMinutes = ((timer.rounds || 1) * timer.durationSec) / 60;
  return { ...timer, left, status, workedMinutes };
}
