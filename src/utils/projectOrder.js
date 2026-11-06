import { useEffect, useState } from "react";

// the order projects were dragged into on the Projects page, as an id list.
// kept in localStorage (settings sync mirrors it to the account,
// utils/settingsSync) because the projects table has no position column:
// projects load oldest first. projects missing from the list (new, or never
// dragged) keep that order after the ones that are in it
export const PROJECT_ORDER_KEY = "projectOrder";

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(PROJECT_ORDER_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export function useProjectOrder() {
  const [ids, setIds] = useState(load);

  useEffect(() => {
    localStorage.setItem(PROJECT_ORDER_KEY, JSON.stringify(ids));
  }, [ids]);

  // projects in the saved order (a stable sort, so unlisted ones keep their
  // relative order, at the end)
  const sortProjects = (projects) => {
    const rank = new Map(ids.map((id, i) => [id, i]));
    const at = (p) => rank.get(p.id) ?? Infinity;
    return [...projects].sort((a, b) => at(a) - at(b));
  };

  return { sortProjects, saveOrder: setIds };
}
