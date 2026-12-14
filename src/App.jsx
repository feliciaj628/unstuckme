import { useState, useEffect, lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { isPreviewUser } from "./lib/preview";
import Navbar from "./components/ui/Navbar";
import SyncStatus, { LoadGate, GuestNote } from "./components/ui/SyncStatus";
import {
  applyTheme,
  applyFont,
  applyTextSize,
  applyCalm,
  currentSettings,
  currentCalm,
} from "./lib/themes";
import CategoriesProvider from "./providers/CategoriesProvider";
import ReminderBanner from "./components/hub/ReminderBanner";
import CalmProvider from "./providers/CalmProvider";
import PrefsProvider from "./providers/PrefsProvider";
import AuthProvider from "./providers/AuthProvider";
import { useAuth } from "./providers/auth";
import {
  supabase,
  tasksSync,
  projectsSync,
  flushSaves,
  resetSaves,
} from "./lib/supabase";
import { getWeekKey, localDateKey } from "./utils/dates";
import { newId } from "./utils/ids";
import {
  GUEST_TASKS_KEY,
  GUEST_PROJECTS_KEY,
  GUEST_CLAIM_KEY,
  readGuestList,
  writeGuestList,
  clearGuestLists,
} from "./utils/guestData";
import { addDueToToday, syncLinkedDone } from "./utils/projectLinks";
import {
  autoAddToToday,
  linkSteps,
  useAutoAddAll,
  writeAutoAdd,
} from "./utils/goalAutoAdd";
import {
  goalAsProject,
  isDated,
  syncGoalSteps,
  useLongGoalsAll,
  writeLongGoals,
} from "./utils/longGoals";
import { useSettingsSync } from "./utils/settingsSync";
import { useTaskTimer, stopTaskTimer } from "./utils/taskTimer";
import { clock, useTitleTimer } from "./utils/useTitleTimer";
import { useToday } from "./utils/useToday";
import "./App.css";
// seasonal packs keep their tokens + decorations in their own sheets; loaded
// after App.css so their [data-theme] blocks win over its shared defaults
import "./styles/seasons/spring.css";
import "./styles/seasons/summer.css";
import "./styles/seasons/autumn.css";
import "./styles/seasons/valentines.css";
// premium collections kept in their own sheets, loaded after App.css too
import "./styles/packs/daysky.css";

// pages load on first visit, so the first paint doesn't wait for every
// page's code (dnd-kit, confetti…)
const Home = lazy(() => import("./pages/Home"));
const Hub = lazy(() => import("./pages/Hub"));
const Projects = lazy(() => import("./pages/Projects"));
const BrainDump = lazy(() => import("./pages/BrainDump"));
const StartSmall = lazy(() => import("./pages/StartSmall"));
const Start = lazy(() => import("./pages/Start"));
const StartV2 = lazy(() => import("./pages/StartV2"));
const Unstuck = lazy(() => import("./pages/Unstuck"));
const Bingo = lazy(() => import("./pages/Bingo"));
const Wheel = lazy(() => import("./pages/Wheel"));
const Play = lazy(() => import("./pages/Play"));
const Challenges = lazy(() => import("./pages/Challenges"));
const Progress = lazy(() => import("./pages/Progress"));
const Login = lazy(() => import("./pages/Login"));
const Settings = lazy(() => import("./pages/Settings"));
const Themes = lazy(() => import("./pages/Themes"));
const NotFound = lazy(() => import("./pages/NotFound"));

// apply saved theme+font+text size+calm before first paint; keeps React
// render pure
const saved = currentSettings();
applyTheme(saved.theme, saved.variant);
applyFont(saved.font);
applyTextSize(saved.textSize);
applyCalm(currentCalm());

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function App() {
  return (
    <AuthProvider>
      <AppInner />
    </AuthProvider>
  );
}

// a running task timer shows in the tab title on every page, and is
// cleared once its task is deleted (checked only after this user's tasks
// have loaded, so an empty list mid-load doesn't stop it). finished tasks
// keep theirs: a task done today can run another session
function TaskTimerTitle({ tasks, projects, ready }) {
  const timer = useTaskTimer();
  const taskId = timer?.taskId;
  useEffect(() => {
    if (!ready || taskId == null) return;
    const all = [...tasks, ...projects.flatMap((p) => p.tasks || [])];
    if (!all.some((t) => t.id === taskId)) stopTaskTimer();
  }, [ready, taskId, tasks, projects]);
  useTitleTimer(
    !timer
      ? null
      : timer.status === "finished"
        ? "Time's up!"
        : timer.status === "paused"
          ? `Paused ${clock(timer.left)}`
          : `${clock(timer.left)} left`,
  );
  return null;
}

function readJson(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

// ids already used in the account (or not whole numbers, which the bigint
// id columns reject) get fresh ones
function withFreeIds(items, taken) {
  const used = new Set(taken.map((x) => x.id));
  return items.map((x) => {
    const id = Number.isInteger(x.id) && !used.has(x.id) ? x.id : newId();
    used.add(id);
    return id === x.id ? x : { ...x, id };
  });
}

// fetches the user's tasks+projects; goals made as a guest in this browser
// are appended to the account (and saved) first, then the guest copy is
// cleared. returns null when the load was abandoned (user changed)
async function loadAccount(userId, isCancelled) {
  const [tasks, projects] = await Promise.all([
    tasksSync.load(userId),
    projectsSync.load(userId),
  ]);
  if (isCancelled()) return null;
  let guestTasks = readGuestList(GUEST_TASKS_KEY);
  let guestProjects = readGuestList(GUEST_PROJECTS_KEY);
  if (!guestTasks.length && !guestProjects.length) return { tasks, projects };
  // ids are made safe once per account and written back, so an upload cut
  // short resumes with the same ids instead of adding copies
  if (localStorage.getItem(GUEST_CLAIM_KEY) !== userId) {
    guestTasks = withFreeIds(guestTasks, tasks);
    guestProjects = withFreeIds(guestProjects, projects);
    writeGuestList(GUEST_TASKS_KEY, guestTasks);
    writeGuestList(GUEST_PROJECTS_KEY, guestProjects);
    localStorage.setItem(GUEST_CLAIM_KEY, userId);
  }
  const join = (account, guest) => {
    const ids = new Set(guest.map((x) => x.id));
    return [...account.filter((x) => !ids.has(x.id)), ...guest];
  };
  const all = { tasks: join(tasks, guestTasks), projects: join(projects, guestProjects) };
  tasksSync.save(userId, all.tasks);
  projectsSync.save(userId, all.projects);
  if (!(await flushSaves())) throw new Error("couldn't move guest goals into the account");
  clearGuestLists();
  return isCancelled() ? null : all;
}

function AppInner() {
  const { user, ready: authReady } = useAuth();
  const userId = (supabase && user?.id) || null;
  // Hub layout, favorites, progress, theme… follow the account
  useSettingsSync(userId);
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  // a project task sent to Today stays linked to its copy (utils/
  // projectLinks): when either side is checked off or reopened, the other
  // follows. done during render (React's "adjust state when inputs change"
  // pattern): the last synced lists are kept in state, and a change to
  // either list mirrors any flipped link before the next paint
  const [linked, setLinked] = useState({ tasks, projects });
  if (linked.tasks !== tasks || linked.projects !== projects) {
    const next = syncLinkedDone(linked, { tasks, projects });
    setLinked(next);
    if (next.tasks !== tasks) setTasks(next.tasks);
    if (next.projects !== projects) setProjects(next.projects);
  }
  // whose lists are in state ("guest" or a user id) and how loading went;
  // anything else reads as loading. signed in, nothing saves until "ready",
  // so a failed or unfinished load can never overwrite the account
  const owner = userId ?? "guest";
  const [loaded, setLoaded] = useState({ owner: null, status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const status = authReady && loaded.owner === owner ? loaded.status : "loading";
  const retryLoad = () => {
    setLoaded({ owner, status: "loading" });
    setAttempt((n) => n + 1);
  };

  // project tasks due today join Today's goals on their own, once the lists
  // are loaded (and again when the day rolls over or a due date changes).
  // long-term goals (projects or Hub goals) with "Auto add" on get their step
  // or work session too, and a Hub goal's step follows its Today copy
  const todayKey = localDateKey(useToday());
  const autoAdd = useAutoAddAll();
  const longGoals = useLongGoalsAll();
  useEffect(() => {
    if (status !== "ready") return;
    const due = addDueToToday({ tasks, projects }, todayKey);
    const auto = autoAddToToday(
      {
        tasks: due.tasks,
        owners: [...due.projects, ...longGoals.filter(isDated).map(goalAsProject)],
        autoAdd,
      },
      todayKey,
    );
    const nextProjects = linkSteps(due.projects, auto.links, "tasks");
    const nextGoals = syncGoalSteps(
      linkSteps(longGoals, auto.links, "steps"),
      auto.tasks,
    );
    if (
      auto.tasks === tasks &&
      nextProjects === projects &&
      nextGoals === longGoals
    )
      return;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      if (auto.autoAdd !== autoAdd) writeAutoAdd(auto.autoAdd);
      if (nextGoals !== longGoals) writeLongGoals(nextGoals);
      setTasks(auto.tasks);
      setProjects(nextProjects);
    });
    return () => {
      cancelled = true;
    };
  }, [status, todayKey, tasks, projects, autoAdd, longGoals]);

  // depends on the user's id, not the user object: token refreshes hand out
  // a new object and mustn't reload (and overwrite) the lists
  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;
    resetSaves();
    if (!userId) {
      // logged out: lists live in this browser
      queueMicrotask(() => {
        if (cancelled) return;
        setTasks(readGuestList(GUEST_TASKS_KEY));
        setProjects(readGuestList(GUEST_PROJECTS_KEY));
        setLoaded({ owner: "guest", status: "ready" });
      });
    } else {
      loadAccount(userId, () => cancelled).then(
        (lists) => {
          if (!lists || cancelled) return;
          setTasks(lists.tasks);
          setProjects(lists.projects);
          setLoaded({ owner: userId, status: "ready" });
        },
        (e) => {
          console.error("load:", e);
          if (!cancelled) setLoaded({ owner: userId, status: "error" });
        },
      );
    }
    return () => {
      cancelled = true;
    };
  }, [authReady, userId, attempt]);

  // saves: changed rows to the account (debounced), or the whole lists to
  // this browser for a guest
  useEffect(() => {
    if (status !== "ready") return;
    if (userId) {
      tasksSync.save(userId, tasks);
      projectsSync.save(userId, projects);
    } else {
      writeGuestList(GUEST_TASKS_KEY, tasks);
      writeGuestList(GUEST_PROJECTS_KEY, projects);
    }
  }, [status, userId, tasks, projects]);

  // other tabs/devices: leaving the tab saves now; coming back saves anything
  // pending, then merges in the server's lists (edits made here meanwhile
  // win). each list applies on its own, so one failing can't strand the other
  useEffect(() => {
    if (!userId || status !== "ready") return;
    let cancelled = false;
    const pull = (sync, setList) =>
      sync
        .pull(userId)
        .then((merge) => merge && !cancelled && setList(merge))
        .catch((e) => console.error("refresh:", e));
    const onVisibility = () => {
      if (document.visibilityState !== "visible") {
        flushSaves();
        return;
      }
      pull(tasksSync, setTasks);
      pull(projectsSync, setProjects);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [userId, status]);

  // retag tasks (top-level + inside projects) when a category is renamed
  const renameCategory = (oldName, newName) => {
    const retag = (t) =>
      t.category === oldName ? { ...t, category: newName } : t;
    setTasks((prev) => prev.map(retag));
    setProjects((prev) =>
      prev.map((p) => ({ ...p, tasks: p.tasks.map(retag) })),
    );
  };

  const [progress, setProgress] = useState(() => {
    const weekKey = getWeekKey();
    // a corrupt value (settings sync copies it everywhere) must not crash
    // the app before it renders
    const saved = readJson("weekProgress");
    if (saved?.weekKey === weekKey && saved.days) return saved;
    return {
      weekKey,
      days: Object.fromEntries(DAY_LABELS.map((d) => [d, {}])),
    };
  });

  useEffect(() => {
    localStorage.setItem("weekProgress", JSON.stringify(progress));

    // keep a per-date history across the Monday reset (feeds the parked
    // streak in components/hub/Streak.jsx)
    const todayCounts = progress.days[DAY_LABELS[new Date().getDay()]] || {};
    const total = Object.values(todayCounts).reduce((s, n) => s + n, 0);
    const dateKey = localDateKey();
    try {
      const history =
        JSON.parse(localStorage.getItem("dayCompletions")) || {};
      history[dateKey] = total;
      // keep only the last 400 days
      const keys = Object.keys(history).sort();
      while (keys.length > 400) delete history[keys.shift()];
      localStorage.setItem("dayCompletions", JSON.stringify(history));
    } catch {
      /* corrupt history - leave as-is */
    }
  }, [progress]);

  // pages that show or edit tasks/projects wait for the lists
  const gate = (page) => (
    <LoadGate status={status} onRetry={retryLoad}>
      {page}
    </LoadGate>
  );
  // preview-only pages: wait for auth, then send everyone else home
  const previewGate = (page) =>
    !authReady ? null : isPreviewUser(user) ? gate(page) : <Navigate to="/" replace />;

  return (
    <BrowserRouter>
      <CategoriesProvider onRename={renameCategory}>
      <CalmProvider>
      <PrefsProvider>
      <Navbar />
      <GuestNote />
      <TaskTimerTitle
        tasks={tasks}
        projects={projects}
        ready={status === "ready"}
      />
      <Suspense
        fallback={
          <p role="status" className="py-16 text-center text-soft">
            Loading…
          </p>
        }
      >
      <Routes>
        <Route
          path="/"
          element={gate(
            <Home
              tasks={tasks}
              setTasks={setTasks}
              progress={progress}
              setProgress={setProgress}
            />,
          )}
        />
        <Route
          path="/hub"
          element={gate(
            <Hub
              tasks={tasks}
              setTasks={setTasks}
              projects={projects}
              setProjects={setProjects}
              progress={progress}
              setProgress={setProgress}
            />,
          )}
        />
        <Route
          path="/projects"
          element={gate(<Projects projects={projects} setProjects={setProjects} tasks={tasks} setTasks={setTasks} setProgress={setProgress} />)}
        />
        <Route
          path="/braindump"
          element={gate(
            <BrainDump setTasks={setTasks} />,
          )}
        />
        <Route
          path="/start"
          element={gate(<Start tasks={tasks} setTasks={setTasks} />)}
        />
        <Route
          path="/start-v2"
          element={previewGate(
            <StartV2
              tasks={tasks}
              setTasks={setTasks}
              setProgress={setProgress}
            />,
          )}
        />
        <Route
          path="/start-small"
          element={gate(
            <StartSmall
              tasks={tasks}
              setTasks={setTasks}
              setProgress={setProgress}
            />,
          )}
        />
        <Route
          path="/unstuck"
          element={previewGate(<Unstuck tasks={tasks} setTasks={setTasks} />)}
        />
        <Route
          path="/bingo"
          element={gate(<Bingo tasks={tasks} setTasks={setTasks} projects={projects} />)}
        />
        <Route
          path="/wheel"
          element={gate(<Wheel tasks={tasks} projects={projects} />)}
        />
        <Route
          path="/play"
          element={gate(<Play tasks={tasks} projects={projects} />)}
        />
        <Route
          path="/challenges"
          element={gate(
            <Challenges
              tasks={tasks}
              setTasks={setTasks}
              setProgress={setProgress}
            />,
          )}
        />
        <Route path="/progress" element={<Progress progress={progress} />} />
        <Route path="/login" element={<Login />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/themes" element={<Themes />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>
      <SyncStatus />
      <ReminderBanner />
      </PrefsProvider>
      </CalmProvider>
      </CategoriesProvider>
    </BrowserRouter>
  );
}
