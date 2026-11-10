import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import PageTitle from "../components/ui/PageTitle";
import ThemeSection from "../components/settings/ThemeSection";
import TasksSection from "../components/settings/TasksSection";
import CheckInsSection from "../components/settings/CheckInsSection";
import CalmSection from "../components/settings/CalmSection";
import AccountSection from "../components/settings/AccountSection";

function Settings() {
  const location = useLocation();
  // sections start collapsed (account opens when linked as #account); each
  // toggles independently
  const [open, setOpen] = useState(() =>
    location.hash === "#account" ? { account: true } : {},
  );
  const toggleSection = (key) =>
    setOpen((prev) => ({ ...prev, [key]: !prev[key] }));
  // #account (from the navbar's Account settings): open and scroll to it,
  // also when already on this page. opened during render, keyed on the
  // navigation, so it doesn't re-open after the user collapses it
  const [hashKey, setHashKey] = useState(null);
  if (location.hash === "#account" && hashKey !== location.key) {
    setHashKey(location.key);
    setOpen((prev) => ({ ...prev, account: true }));
  }
  useEffect(() => {
    if (location.hash !== "#account") return;
    document.getElementById("account")?.scrollIntoView({ block: "start" });
  }, [location.hash, location.key]);

  return (
    <div className="py-8 px-4">
      <PageTitle subtitle="Make it yours.">Settings</PageTitle>

      {/* every section in one shared card, split by thin dividers */}
      <div className="mx-auto max-w-3xl card divide-y divide-(--card-border)">
        {/* Theme: colors + fonts as subcategories */}
        <ThemeSection
          open={open.theme}
          onToggle={() => toggleSection("theme")}
        />

        {/* Tasks: categories + completion */}
        <TasksSection
          open={open.tasks}
          onToggle={() => toggleSection("tasks")}
        />

        {/* Daily check-ins */}
        <CheckInsSection
          open={open.checkins}
          onToggle={() => toggleSection("checkins")}
        />

        {/* Calm mode */}
        <CalmSection open={open.calm} onToggle={() => toggleSection("calm")} />

        {/* Account */}
        <AccountSection
          open={open.account}
          onToggle={() => toggleSection("account")}
        />
      </div>
    </div>
  );
}

export default Settings;
