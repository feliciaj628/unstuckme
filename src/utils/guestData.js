// tasks/projects made while logged out live here, so a guest's goals survive
// a reload; signing in moves them into the account (App.jsx) and clears them
export const GUEST_TASKS_KEY = "guestTasks";
export const GUEST_PROJECTS_KEY = "guestProjects";
// user id the guest lists' ids were made safe for: an upload cut short
// (e.g. by a reload) resumes with the same ids instead of adding copies
export const GUEST_CLAIM_KEY = "guestClaimedBy";
// "log in to save across devices" note was closed; per browser, not per user
export const GUEST_NOTE_KEY = "guestNoteDismissed";

export function readGuestList(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export function writeGuestList(key, list) {
  if (list.length) localStorage.setItem(key, JSON.stringify(list));
  else localStorage.removeItem(key);
}

export function clearGuestLists() {
  localStorage.removeItem(GUEST_TASKS_KEY);
  localStorage.removeItem(GUEST_PROJECTS_KEY);
  localStorage.removeItem(GUEST_CLAIM_KEY);
}
