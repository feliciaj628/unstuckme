// a task's completion log: one entry per round done ("Drink water ×3"); timed
// rounds also carry the minutes worked. entry: { id, at (ISO), minutes|null }.
// checking a task off logs its first round; stacking adds more, and every
// round counts as one completion on the progress stats.

// tasks finished before the log existed count as one round at completedAt
export function roundsOf(task) {
  if (task?.log?.length) return task.log;
  return task?.done && task.completedAt
    ? [{ id: 0, at: task.completedAt, minutes: null }]
    : [];
}

// logs one round: completes an open task, or stacks onto a finished one
// (which keeps its original completedAt, so it stays in Completed). the id
// derives from the time, bumped past any round logged in the same moment
export function withRound(task, { at, minutes = null }) {
  const log = [...roundsOf(task)];
  const used = new Set(log.map((e) => e.id));
  let id = Date.parse(at);
  while (used.has(id)) id++;
  log.push({ id, at, minutes });
  return {
    ...task,
    done: true,
    completedAt: task.done && task.completedAt ? task.completedAt : at,
    log,
  };
}

// removes one round; removing the last one reopens the task
export function withoutRound(task, entryId) {
  const log = roundsOf(task).filter((e) => e.id !== entryId);
  return log.length
    ? { ...task, log }
    : { ...task, done: false, completedAt: undefined, log: [] };
}

// reopens the task, dropping every round
export const withoutRounds = (task) => ({
  ...task,
  done: false,
  completedAt: undefined,
  log: [],
});

export const totalMinutes = (task) =>
  roundsOf(task).reduce((sum, e) => sum + (e.minutes || 0), 0);

// pass `today` from useToday() so renders stay pure
export const isOnDay = (iso, today) =>
  !!iso && new Date(iso).toDateString() === today.toDateString();

// "45 min", "1 hr 30 min"
export function formatMinutes(m) {
  const h = Math.floor(m / 60);
  const rest = m % 60;
  if (!h) return `${rest} min`;
  return rest ? `${h} hr ${rest} min` : `${h} hr`;
}
