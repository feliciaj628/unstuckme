import { useEffect } from "react";
import { fetchSettings, saveSettings } from "../lib/supabase";

// everything the app keeps in localStorage (Hub layout, favorites, progress,
// theme, bingo…) is mirrored to the account as one snapshot, so it survives
// the browser clearing site data and follows the user across devices.
// Supabase's own auth keys ("sb-…") and the sync bookkeeping below stay
// per-browser.
const META_KEY = "settingsSyncMeta"; // { userId, saved }: last JSON synced here
const isSynced = (key) => !key.startsWith("sb-") && key !== META_KEY;
const UPLOAD_EVERY_MS = 3000;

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
// when they mount, so when the account brings changes this tab hadn't seen,
// the page reloads to show them
export function useSettingsSync(userId) {
  useEffect(() => {
    if (!userId) {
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
        const base =
          meta.userId === userId && meta.saved ? JSON.parse(meta.saved) : null;
        const local = snapshotLocal();
        const remote = (await fetchSettings(userId)) || {};
        const merged = mergeSnapshots(base, local, remote);
        const mergedJson = canonical(merged);
        if (mergedJson !== canonical(remote) && !(await saveSettings(userId, merged))) {
          throw new Error("settings save failed");
        }
        const pulled = mergedJson !== canonical(local);
        if (pulled) restoreLocal(merged);
        writeMeta(userId, mergedJson);
        return pulled;
      })().finally(() => {
        inFlight = null;
      }));

    const syncAndShow = () =>
      sync()
        .then((pulled) => pulled && !cancelled && window.location.reload())
        // e.g. user_settings table not created yet, or offline: stay local
        .catch((e) => console.error("settings sync:", e));
    const hasLocalChanges = () => canonical(snapshotLocal()) !== readMeta().saved;
    const tick = () => hasLocalChanges() && syncAndShow();
    const onVisibility = () =>
      document.visibilityState === "visible" ? syncAndShow() : tick();

    syncAndShow().then(() => {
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
