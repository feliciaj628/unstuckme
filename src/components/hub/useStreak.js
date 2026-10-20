// PARKED with ./Streak.jsx — see that file for how to re-add the streak.
import { localDateKey as dateKey } from "../../utils/dates";

// empty days pause the streak automatically; this many in a row are forgiven,
// one more ends it
export const MAX_PAUSE_DAYS = 2;

export function shiftDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem("dayCompletions")) || {};
  } catch {
    return {};
  }
}

// doneToday comes from live progress, since today's history entry is only
// written after the progress state saves
export function useStreak(doneToday) {
  const history = loadHistory();
  const now = new Date();
  const didOn = (key) => (history[key] || 0) > 0;

  // streak walk from yesterday back: done days add to the count; empty days
  // pause it automatically without adding, up to MAX_PAUSE_DAYS in a row;
  // one more empty day ends it. Today only counts once something is done,
  // so a fresh morning never shows 0.
  let count = doneToday ? 1 : 0;
  let gap = 0;
  const pausedKeys = new Set();
  let pending = [];
  for (let i = 1; i <= 366; i++) {
    const key = dateKey(shiftDays(now, -i));
    if (didOn(key)) {
      count++;
      gap = 0;
      // empty days bridged by this completion count as paused
      pending.forEach((k) => pausedKeys.add(k));
      pending = [];
    } else if (gap < MAX_PAUSE_DAYS) {
      gap++;
      pending.push(key);
    } else {
      break;
    }
  }

  // how many empty days in a row ending yesterday; with today not done yet,
  // that decides whether the streak is paused and how long it has left
  let emptyRun = 0;
  while (
    emptyRun < MAX_PAUSE_DAYS + 1 &&
    !didOn(dateKey(shiftDays(now, -(emptyRun + 1))))
  ) {
    emptyRun++;
  }
  // paused = an active streak with no goal yet today and at least one empty
  // day already bridged. a normal morning (yesterday done) isn't "paused"
  const paused = count > 0 && !doneToday && emptyRun > 0;
  // today is the last forgiven day when the run already used up the rest
  const lastChance = paused && emptyRun >= MAX_PAUSE_DAYS;
  // the empty days leading up to today haven't been bridged by a completion
  // yet, but while the streak is still alive they're paused too
  if (count > 0) {
    for (let i = 1; i <= Math.min(emptyRun, MAX_PAUSE_DAYS); i++) {
      pausedKeys.add(dateKey(shiftDays(now, -i)));
    }
  }

  return { count, paused, lastChance, pausedKeys, didOn, now };
}
