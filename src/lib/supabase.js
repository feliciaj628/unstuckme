import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

// read before createClient: the client clears the hash while it starts up
export const recoveryAtLoad =
  typeof window !== "undefined" && /type=recovery/.test(window.location.hash);

// null until .env.local has real values - callers must guard on `supabase`
export const supabase = url && key ? createClient(url, key) : null;

// ---- list sync (tasks, projects) -------------------------------------------
// each list remembers the rows it last saw on the server (`base`). a save
// upserts only rows that differ from it and deletes only ids that were in it
// and are gone locally, so a second tab or device never deletes rows it
// hasn't seen. saves are debounced and run one at a time per table
const sameRow = (a, b, ignorePosition) =>
  !!a &&
  JSON.stringify(ignorePosition ? { ...a, position: undefined } : a) ===
    JSON.stringify(ignorePosition ? { ...b, position: undefined } : b);

// "idle" until something saves; "saving" covers the debounce wait too
let saveStatus = "idle";
const statusListeners = new Set();
const syncers = [];

function updateSaveStatus() {
  const states = syncers.map((s) => s.state());
  const next = states.includes("saving")
    ? "saving"
    : states.includes("error")
      ? "error"
      : states.includes("saved")
        ? "saved"
        : "idle";
  if (next === saveStatus) return;
  saveStatus = next;
  statusListeners.forEach((fn) => fn());
}

export const getSaveStatus = () => saveStatus;
export function subscribeSaveStatus(fn) {
  statusListeners.add(fn);
  return () => statusListeners.delete(fn);
}

// local wins for items edited/added here since the last sync; everything
// else takes the server's version, so other devices' adds, edits and deletes
// show up. with nothing pending the server's order wins too
function mergeList(local, remote, base, rowsOf) {
  const localRows = rowsOf(local);
  const localIds = new Set(local.map((x) => x.id));
  const removedHere = new Set([...base.keys()].filter((id) => !localIds.has(id)));
  const dirty =
    removedHere.size > 0 || localRows.some((r) => !sameRow(base.get(r.id), r));
  if (!dirty) return remote;
  const remoteById = new Map(remote.map((x) => [x.id, x]));
  const out = [];
  local.forEach((item, i) => {
    if (!sameRow(base.get(item.id), localRows[i], true)) out.push(item);
    else if (remoteById.has(item.id)) out.push(remoteById.get(item.id));
    // else: deleted on another device
  });
  for (const item of remote) {
    if (!localIds.has(item.id) && !removedHere.has(item.id)) out.push(item);
  }
  return out;
}

function createListSync({ table, rowsOf, fetchItems }) {
  let base = new Map(); // id -> row as last seen on the server
  let last = null; // { userId, list } most recently handed to save()
  let timer = null;
  let queue = Promise.resolve();
  let gen = 0; // bumped on reset so stale requests can't touch `base`
  let state = "idle"; // idle | saving | saved | error
  let running = 0;

  const setState = (s) => {
    state = s;
    updateSaveStatus();
  };
  const enqueue = (op) => {
    const run = queue.then(op);
    queue = run.catch(() => {});
    return run;
  };

  const push = (userId, list) => {
    const myGen = gen;
    running++;
    return enqueue(async () => {
      if (myGen !== gen) return;
      const rows = rowsOf(list, userId);
      const ids = new Set(rows.map((r) => r.id));
      const changed = rows.filter((r) => !sameRow(base.get(r.id), r));
      const removed = [...base.keys()].filter((id) => !ids.has(id));
      if (changed.length) {
        const { error } = await supabase
          .from(table)
          .upsert(changed, { onConflict: "user_id,id" });
        if (error) throw error;
        if (myGen === gen) changed.forEach((r) => base.set(r.id, r));
      }
      // chunked so a big clear-out can't overflow the request url
      for (let i = 0; i < removed.length; i += 100) {
        const chunk = removed.slice(i, i + 100);
        const { error } = await supabase
          .from(table)
          .delete()
          .eq("user_id", userId)
          .in("id", chunk);
        if (error) throw error;
        if (myGen === gen) chunk.forEach((id) => base.delete(id));
      }
    }).then(
      () => {
        running--;
        if (myGen === gen && !timer && !running) setState("saved");
        return true;
      },
      (e) => {
        running--;
        console.error(`save ${table}:`, e);
        if (myGen === gen) setState("error");
        return false;
      },
    );
  };

  // true when `list` differs from what the server last agreed on
  const isDirty = (list, userId) => {
    const rows = rowsOf(list, userId);
    return rows.length !== base.size || rows.some((r) => !sameRow(base.get(r.id), r));
  };

  // runs a waiting save now (or re-sends a failed one); resolves true when
  // the server is current
  const flush = () => {
    if (timer || (state === "error" && last)) {
      clearTimeout(timer);
      timer = null;
      return push(last.userId, last.list);
    }
    return enqueue(() => {}).then(() => state !== "error");
  };

  const sync = {
    state: () => state,
    // debounced: saves only what changed since the server last agreed
    save(userId, list) {
      if (!supabase || !userId || list === last?.list) return;
      last = { userId, list };
      clearTimeout(timer);
      timer = null;
      if (!isDirty(list, userId)) {
        // e.g. an edit undone before it saved
        if (!running && state === "saving") setState("saved");
        return;
      }
      if (state !== "saving") setState("saving");
      timer = setTimeout(() => {
        timer = null;
        push(userId, list);
      }, 800);
    },
    flush,
    // re-sends the latest list after a failed save
    retry() {
      if (state === "error" && last) {
        setState("saving");
        push(last.userId, last.list);
      }
    },
    // first load for a user: the fetched rows become the base
    async load(userId) {
      const myGen = gen;
      const items = await enqueue(() => fetchItems(userId));
      if (myGen === gen) base = new Map(rowsOf(items, userId).map((r) => [r.id, r]));
      return items;
    },
    // saves anything pending, then fetches the server's current list and
    // returns a merge for the caller to apply to its (maybe newer) local
    // list. the server rows become the base right away, so the next save
    // sends only this tab's still-pending edits and deletes. saves queued
    // during the fetch hold a pre-merge list: they're dropped, and applying
    // the merge saves again
    async pull(userId) {
      await flush();
      const myGen = gen;
      const remote = await enqueue(() => fetchItems(userId));
      if (myGen !== gen) return null;
      gen++;
      clearTimeout(timer);
      timer = null;
      last = null;
      const prevBase = base;
      base = new Map(rowsOf(remote, userId).map((r) => [r.id, r]));
      return (local) => mergeList(local, remote, prevBase, (l) => rowsOf(l, userId));
    },
    // forget everything (user changed); in-flight requests can't touch base
    reset() {
      gen++;
      clearTimeout(timer);
      timer = null;
      last = null;
      base = new Map();
      setState("idle");
    },
  };
  syncers.push(sync);
  return sync;
}

// saves every list's pending changes now (sign-out uses this before the
// session ends); resolves true when all reached the server
export async function flushSaves() {
  const results = await Promise.all(syncers.map((s) => s.flush()));
  return results.every(Boolean);
}

export function retrySaves() {
  syncers.forEach((s) => s.retry());
}

export function resetSaves() {
  syncers.forEach((s) => s.reset());
}

// ---- tasks sync ------------------------------------------------------------
// rows mirror the task shape, snake_case for db columns. position: index in
// the list, so a dragged order survives a reload
const toRow = (userId, t, position) => ({
  id: t.id,
  user_id: userId,
  text: t.text,
  category: t.category || null,
  difficulty: t.difficulty || null,
  priority: t.priority || null,
  time_estimate: t.timeEstimate || null,
  description: t.description || null,
  done: !!t.done,
  started: !!t.started,
  subtasks: t.subtasks || [],
  completed_at: t.completedAt || null,
  started_at: t.startedAt || null,
  deferred_until: t.deferredUntil || null,
  position,
  // timed tasks ("work for 15 min") and the per-round completion log
  work_minutes: t.workMinutes || null,
  log: t.log || [],
});

const fromRow = (r) => ({
  id: r.id,
  text: r.text,
  category: r.category || "",
  difficulty: r.difficulty || "",
  priority: r.priority || "",
  timeEstimate: r.time_estimate || "",
  description: r.description || "",
  done: r.done,
  started: r.started || false,
  subtasks: r.subtasks || [],
  completedAt: r.completed_at || undefined,
  startedAt: r.started_at || undefined,
  deferredUntil: r.deferred_until || undefined,
  workMinutes: r.work_minutes || null,
  log: r.log || [],
});

async function fetchTasks(userId) {
  const { data, error } = await supabase
    .from("tasks")
    .select("*")
    .eq("user_id", userId)
    // rows saved before positions existed all hold 0: creation order breaks ties
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data.map(fromRow);
}

export const tasksSync = createListSync({
  table: "tasks",
  rowsOf: (tasks, userId) => tasks.map((t, i) => toRow(userId, t, i)),
  fetchItems: fetchTasks,
});

// ---- projects sync ---------------------------------------------------------
// due_date / remind_days / is_goal: a project can be a long-term goal with a
// deadline; the goal-reminders edge function reads these to send emails.
// pinned / color: sidebar pin and accent dot on the Projects page
const projectToRow = (userId, p) => ({
  id: p.id,
  user_id: userId,
  name: p.name,
  tasks: p.tasks || [],
  due_date: p.dueDate || null,
  remind_days: p.remindDays ?? null,
  is_goal: !!p.isGoal,
  pinned: !!p.pinned,
  color: p.color || null,
});

const projectFromRow = (r) => ({
  id: r.id,
  name: r.name,
  tasks: r.tasks || [],
  dueDate: r.due_date || null,
  remindDays: r.remind_days ?? null,
  isGoal: !!r.is_goal,
  pinned: !!r.pinned,
  color: r.color || null,
});

async function fetchProjects(userId) {
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data.map(projectFromRow);
}

export const projectsSync = createListSync({
  table: "projects",
  rowsOf: (projects, userId) => projects.map((p) => projectToRow(userId, p)),
  fetchItems: fetchProjects,
});

// ---- settings sync ---------------------------------------------------------
// data: { [localStorageKey]: string } - see utils/settingsSync.js
export async function fetchSettings(userId) {
  const { data, error } = await supabase
    .from("user_settings")
    .select("data")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data?.data ?? null;
}

export async function saveSettings(userId, data) {
  if (!supabase || !userId) return false;
  const { error } = await supabase
    .from("user_settings")
    .upsert(
      { user_id: userId, data, updated_at: new Date().toISOString() },
      { onConflict: "user_id" },
    );
  if (error) {
    console.error("saveSettings:", error);
    return false;
  }
  return true;
}