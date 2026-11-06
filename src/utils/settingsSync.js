import { useEffect } from "react";
import { fetchSettings, saveSettings } from "../lib/supabase";
import { TIMER_KEY } from "./taskTimer";
import {
  GUEST_TASKS_KEY,
  GUEST_PROJECTS_KEY,
  GUEST_CLAIM_KEY,
  GUEST_NOTE_KEY,
} from "./guestData";

// everything the app keeps in localStorage (Hub layout, favorites, progress,
// theme, bingo…) is mirrored to the account as one snapshot, so it survives
// the browser clearing site data and follows the user across devices.
// Supabase's own auth keys ("sb-…") and the sync bookkeeping below stay
// per-browser.
const META_KEY = "settingsSyncMeta"; // { userId, saved }: last JSON synced here
// a running task timer is per-browser too: syncing it would make other
// devices reload every time it's started, paused or stopped. guest lists are
// uploaded to tasks/projects on sign-in instead
const LOCAL_ONLY = new Set([
  META_KEY,
  TIMER_KEY,
  GUEST_TASKS_KEY,
  GUEST_PROJECTS_KEY,
  GUEST_CLAIM_KEY,
  GUEST_NOTE_KEY,
]);
const isSynced = (key) => !key.startsWith("sb-") && !LOCAL_ONLY.has(key);
const UPLOAD_EVERY_MS = 3000;

// fired on window when another device's settings landed in localStorage
// after the page loaded; components/ui/SyncStatus.jsx offers a refresh
export const SETTINGS_PULLED_EVENT = "settings-pulled";

// the dev server (npm run dev) keeps its own settings: it shares the
// account with the live site, which runs older code that resets settings it
// doesn't know yet (e.g. a new layout) and uploads them, overwriting the
// ones here. tasks and projects still come from the account. set
// VITE_SYNC_SETTINGS=1 in .env.local to sync settings in dev anyway
const SYNC_ENABLED =
  !import.meta.env.DEV || import.meta.env.VITE_SYNC_SETTINGS === "1";

function snapshotLocal() {
  const out = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (isSynced(key)) out[key] = localStorage.getItem(key);
  }
  return out;
}

// key-order independent, so equal snapshots compare equal
const canonical = (data) =>
  JSON.stringify(Object.fromEntries(Object.entries(data).sort()));

function readMeta() {
  try {
    return JSON.parse(localStorage.getItem(META_KEY)) || {};
  } catch {
    return {};
  }
}

function writeMeta(userId, saved) {
  localStorage.setItem(META_KEY, JSON.stringify({ userId, saved }));
}

// sign-out: drops every synced key and the sync bookkeeping, so the next
// account on this browser starts clean (and a later sign-in back into this
// one takes the account's copy instead of seeing everything as deleted)
export function clearSyncedLocal() {
  // dev's own settings aren't the account's copy: keep them on sign-out
  if (!SYNC_ENABLED) return;
  for (const key of Object.keys(snapshotLocal())) localStorage.removeItem(key);
  localStorage.removeItem(META_KEY);
}

// makes this browser match `data` exactly: keys it doesn't have are dropped,
// so reset/default local values can't linger
function restoreLocal(data) {
  for (const key of Object.keys(snapshotLocal())) {
    if (!(key in data)) localStorage.removeItem(key);
  }
  for (const [key, value] of Object.entries(data)) {
    if (isSynced(key) && typeof value === "string") {
      localStorage.setItem(key, value);
    }
  }
}

// three-way merge, key by key, against the snapshot both sides last agreed
// on: a key this browser changed since then keeps its local value (or stays
// deleted); every other key takes the account's value, which may hold another
// device's changes. without a base (first sync of this account here) the
// account's copy wins outright, so a fresh browser's defaults never overwrite
// it. two devices editing the SAME key between syncs: this one wins
export function mergeSnapshots(base, local, remote) {
  if (!base) return Object.keys(remote).length ? { ...remote } : { ...local };
  const out = { ...remote };
  for (const key of new Set([...Object.keys(base), ...Object.keys(local)])) {
    if (local[key] === base[key]) continue;
    if (key in local) out[key] = local[key];
    else delete out[key];
  }
  return out;
}

// module-level so the sign-out button can force the last upload before the
// session dies - after signOut resolves, RLS rejects the write
let flush = null;

// pushes pending local changes now; resolves true when remote is current.
// safe no-op while logged out or before the first sync
export function flushSettings() {
  return flush ? flush() : Promise.resolve(true);
}

// syncs on sign-in, every few seconds while this browser has unsaved changes,
// when the tab is hidden, and when it comes back into view (the moment a
// user switches over from another device). widgets read localStorage once
// when they mount, so when the sign-in sync brings changes the page reloads
// right away (nothing is in progress yet); later ones fire
// SETTINGS_PULLED_EVENT so the user can refresh when it suits them
export function useSettingsSync(userId) {
  useEffect(() => {
    if (!userId || !SYNC_ENABLED) {
      flush = null;
      return;
    }
    let cancelled = false;
    let timer;
    let inFlight = null;

    // one round trip: merge, save the result to the account if it differs,
    // then make local match it. resolves true when local took remote changes.
    // meta.saved is only written after the save succeeds, so a failed save
    // never looks synced
    const sync = () =>
      (inFlight ??= (async () => {
        const meta = readMeta();
        const ours = meta.userId === userId;
        const base = ours && meta.saved ? JSON.parse(meta.saved) : null;
        const current = snapshotLocal();
        // another account's leftovers (e.g. its session expired here) must
        // never move into this one: merge as if this browser were empty
        const local = ours || !meta.userId ? current : {};
        const remote = (await fetchSettings(userId)) || {};
        const merged = mergeSnapshots(base, local, remote);
        const mergedJson = canonical(merged);
        if (mergedJson !== canonical(remote) && !(await saveSettings(userId, merged))) {
          throw new Error("settings save failed");
        }
        const pulled = mergedJson !== canonical(current);
        if (pulled) restoreLocal(merged);
        writeMeta(userId, mergedJson);
        return pulled;
      })().finally(() => {
        inFlight = null;
      }));

    const syncAndShow = (first) =>
      sync()
        .then((pulled) => {
          if (!pulled || cancelled) return;
          if (first) window.location.reload();
          else window.dispatchEvent(new Event(SETTINGS_PULLED_EVENT));
        })
        // e.g. user_settings table not created yet, or offline: stay local
        .catch((e) => console.error("settings sync:", e));
    const hasLocalChanges = () => canonical(snapshotLocal()) !== readMeta().saved;
    const tick = () => hasLocalChanges() && syncAndShow();
    const onVisibility = () =>
      document.visibilityState === "visible" ? syncAndShow() : tick();

    syncAndShow(true).then(() => {
      if (cancelled) return;
      timer = setInterval(tick, UPLOAD_EVERY_MS);
      document.addEventListener("visibilitychange", onVisibility);
      flush = () =>
        hasLocalChanges()
          ? sync().then(() => true, () => false)
          : Promise.resolve(true);
    });

    return () => {
      cancelled = true;
      flush = null;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [userId]);
}
