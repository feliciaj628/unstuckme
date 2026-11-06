import { useEffect, useState } from "react";

// ids of projects marked finished. kept in localStorage (which settings sync
// mirrors to the account, utils/settingsSync) because the projects table has
// no column for it. finished projects move to a collapsed "Finished"
// section on the Projects page and can be reopened
export const FINISHED_PROJECTS_KEY = "finishedProjects";

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(FINISHED_PROJECTS_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export function useFinishedProjects() {
  const [ids, setIds] = useState(load);

  useEffect(() => {
    localStorage.setItem(FINISHED_PROJECTS_KEY, JSON.stringify(ids));
  }, [ids]);

  const isFinished = (id) => ids.includes(id);
  const toggleFinished = (id) =>
    setIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  // a deleted project's id shouldn't linger
  const forget = (id) => setIds((prev) => prev.filter((x) => x !== id));

  return { isFinished, toggleFinished, forget };
}
