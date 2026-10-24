import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

// null until .env.local has real values - callers must guard on `supabase`
export const supabase = url && key ? createClient(url, key) : null;

// ---- tasks sync ------------------------------------------------------------
// rows mirror the task shape, snake_case for db columns
const toRow = (userId, t) => ({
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
});

export async function fetchTasks(userId) {
  const { data, error } = await supabase
    .from("tasks")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data.map(fromRow);
}

let saveTimer;
// debounced: upserts the whole list + deletes rows no longer present
export function saveTasks(userId, tasks) {
  if (!supabase || !userId) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    const rows = tasks.map((t) => toRow(userId, t));
    if (rows.length) {
      const { error } = await supabase
        .from("tasks")
        .upsert(rows, { onConflict: "user_id,id" });
      if (error) console.error("saveTasks upsert:", error);
    }
    const { error } = await supabase
      .from("tasks")
      .delete()
      .eq("user_id", userId)
      .not("id", "in", `(${tasks.map((t) => t.id).join(",") || 0})`);
    if (error) console.error("saveTasks delete:", error);
  }, 800);
}


// ---- projects sync ---------------------------------------------------------
// due_date / remind_days / is_goal: a project can be a long-term goal with a
// deadline; the goal-reminders edge function reads these to send emails
const projectToRow = (userId, p) => ({
  id: p.id,
  user_id: userId,
  name: p.name,
  tasks: p.tasks || [],
  due_date: p.dueDate || null,
  remind_days: p.remindDays ?? null,
  is_goal: !!p.isGoal,
});

const projectFromRow = (r) => ({
  id: r.id,
  name: r.name,
  tasks: r.tasks || [],
  dueDate: r.due_date || null,
  remindDays: r.remind_days ?? null,
  isGoal: !!r.is_goal,
});

export async function fetchProjects(userId) {
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data.map(projectFromRow);
}

let saveProjectsTimer;
export function saveProjects(userId, projects) {
  if (!supabase || !userId) return;
  clearTimeout(saveProjectsTimer);
  saveProjectsTimer = setTimeout(async () => {
    const rows = projects.map((p) => projectToRow(userId, p));
    if (rows.length) {
      const { error } = await supabase
        .from("projects")
        .upsert(rows, { onConflict: "user_id,id" });
      if (error) console.error("saveProjects upsert:", error);
    }
    const { error } = await supabase
      .from("projects")
      .delete()
      .eq("user_id", userId)
      .not("id", "in", `(${projects.map((p) => p.id).join(",") || 0})`);
    if (error) console.error("saveProjects delete:", error);
  }, 800);
}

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