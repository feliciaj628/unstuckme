import { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Navbar from "./components/ui/Navbar";
import Projects from "./pages/Projects";
import Home from "./pages/Home";
import Progress from "./pages/Progress";
import Bingo from "./pages/Bingo";
import Wheel from "./pages/Wheel";
import Hub from "./pages/Hub";
import BrainDump from "./pages/BrainDump";
import Settings from "./pages/Settings";
import Play from "./pages/Play";
import Challenges from "./pages/Challenges";
import Start from "./pages/Start";
import { applyTheme, applyFont, applyCalm, currentSettings, currentCalm } from "./lib/themes";
import CategoriesProvider from "./providers/CategoriesProvider";
import CalmProvider from "./providers/CalmProvider";
import PrefsProvider from "./providers/PrefsProvider";
import AuthProvider from "./providers/AuthProvider";
import Login from "./pages/Login";
import { useAuth } from "./providers/auth";
import { supabase, fetchTasks, saveTasks, fetchProjects, saveProjects } from "./lib/supabase";
import { getWeekKey, localDateKey } from "./utils/dates";
import { useSettingsSync } from "./utils/settingsSync";
import "./App.css";

// apply saved theme+font+calm before first paint; keeps React render pure
const saved = currentSettings();
applyTheme(saved.theme, saved.variant);
applyFont(saved.font);
applyCalm(currentCalm());

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function App() {
  return (
    <AuthProvider>
      <AppInner />
    </AuthProvider>
  );
}

function AppInner() {
  const { user } = useAuth();
  // Hub layout, favorites, progress, theme… follow the account
  useSettingsSync(supabase ? user?.id : null);
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  // true only after this user's remote tasks have been fetched
  const [hydratedUser, setHydratedUser] = useState(null);
  const hydrated = user && hydratedUser === user.id;

  // load this user's tasks+projects on login; reset on logout.
  // hydration flag flips only when BOTH fetches resolve
  useEffect(() => {
    if (!user || !supabase) {
      queueMicrotask(() => {
        setTasks([]);
        setProjects([]);
        setHydratedUser(null);
      });
      return;
    }
    let cancelled = false;
    Promise.all([fetchTasks(user.id), fetchProjects(user.id)])
      .then(([taskRows, projectRows]) => {
        if (!cancelled) {
          setTasks(taskRows);
          setProjects(projectRows);
          setHydratedUser(user.id);
        }
      })
      .catch((e) => console.error("hydration:", e));
    return () => {
      cancelled = true;
    };
  }, [user]);

  // sync writes - gated on hydration so the empty initial state never
  // wipes remote data before the first fetch resolves
  useEffect(() => {
    if (hydrated) {
      saveTasks(user.id, tasks);
      saveProjects(user.id, projects);
    }
  }, [tasks, projects, hydrated, user]);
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
    const saved = localStorage.getItem("weekProgress");
    const weekKey = getWeekKey();
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.weekKey === weekKey) return parsed;
    }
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

  return (
    <BrowserRouter>
      <CategoriesProvider onRename={renameCategory}>
      <CalmProvider>
      <PrefsProvider>
      <Navbar />
      <Routes>
        <Route
          path="/"
          element={
            <Home
              tasks={tasks}
              setTasks={setTasks}
              progress={progress}
              setProgress={setProgress}
            />
          }
        />
        <Route
          path="/hub"
          element={
            <Hub
              tasks={tasks}
              setTasks={setTasks}
              projects={projects}
              setProjects={setProjects}
              progress={progress}
              setProgress={setProgress}
            />
          }
        />
        <Route
          path="/projects"
          element={<Projects projects={projects} setProjects={setProjects} tasks={tasks} setTasks={setTasks} setProgress={setProgress} />}
        />
        <Route
          path="/braindump"
          element={
            <BrainDump
              tasks={tasks}
              setTasks={setTasks}
              projects={projects}
              setProjects={setProjects}
            />
          }
        />
        <Route
          path="/start"
          element={<Start tasks={tasks} setTasks={setTasks} />}
        />
        <Route
          path="/bingo"
          element={<Bingo tasks={tasks} setTasks={setTasks} projects={projects} />}
        />
        <Route
          path="/wheel"
          element={<Wheel tasks={tasks} projects={projects} />}
        />
        <Route
          path="/play"
          element={<Play tasks={tasks} projects={projects} />}
        />
        <Route
          path="/challenges"
          element={<Challenges tasks={tasks} projects={projects} />}
        />
        <Route path="/progress" element={<Progress progress={progress} />} />
        <Route path="/login" element={<Login />} />
        <Route path="/settings" element={<Settings />} />
      </Routes>
      </PrefsProvider>
      </CalmProvider>
      </CategoriesProvider>
    </BrowserRouter>
  );
}
