import { supabase, flushSaves, resetSaves } from "./supabase";
import { flushSettings, clearSyncedLocal } from "../utils/settingsSync";
import { TIMER_KEY } from "../utils/taskTimer";
import { clearGuestLists } from "../utils/guestData";

// signs out and leaves nothing of the user's in this browser. pending
// settings and task/project saves go up first, while the session can still
// write (each gives up on failure; skip with flush: false, e.g. after the
// account was deleted). ends in a full page load of `redirectTo`, so no
// widget keeps the old account's data in memory
export async function signOut({ redirectTo = "/", flush = true } = {}) {
  if (flush) await Promise.all([flushSettings(), flushSaves()]);
  resetSaves();
  await supabase?.auth.signOut();
  clearSyncedLocal();
  localStorage.removeItem(TIMER_KEY);
  localStorage.removeItem("brainDump");
  clearGuestLists();
  window.location.assign(redirectTo);
}
