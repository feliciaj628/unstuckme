import { useEffect } from "react";
import { fetchSettings, saveSettings } from "../lib/supabase";

// everything the app keeps in localStorage (Hub layout, favorites, progress,
// theme, bingo…) is mirrored to the account as one snapshot, so it survives
// the browser clearing site data. Supabase's own auth keys ("sb-…") and the
// sync bookkeeping below stay per-browser.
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

// makes this browser match the account exactly: keys the account doesn't
// have are dropped, so reset/default local values can't linger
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
// module-level so the sign-out button can force the last upload before the
// session dies - after signOut resolves, RLS rejects the write and the stale
// remote would clobber local changes on the next login
let flush = null;

// pushes pending local changes now; resolves true when remote is current.
// safe no-op while logged out or before the first sync decides local is current
export function flushSettings() {
  return flush ? flush() : Promise.resolve(true);
}

// on sign-in: if the account's copy changed somewhere this browser didn't
// see (another device, or this browser lost its data), restore it and reload
// so every widget re-reads it. otherwise this browser is current and its
// changes upload every few seconds and when the tab is hidden.
export function useSettingsSync(userId) {
  useEffect(() => {
    if (!userId) {
      flush = null;
      return;
    }
    let cancelled = false;
    let timer;

    // meta.saved is only written after the upsert succeeds - marking it early
    // made a failed save look current, so the next login restored stale remote
    const upload = async () => {
      const local = canonical(snapshotLocal());
      if (local === readMeta().saved) return true;
      const ok = await saveSettings(userId, JSON.parse(local));
      if (ok) writeMeta(userId, local);
      return ok;
    };
    const onHide = () => document.visibilityState === "hidden" && upload();

    fetchSettings(userId)
      .then((remote) => {
        if (cancelled) return;
        const meta = readMeta();
        if (remote) {
          const remoteJson = canonical(remote);
          const seenHere = meta.userId === userId && meta.saved === remoteJson;
          if (!seenHere) {
            restoreLocal(remote);
            writeMeta(userId, remoteJson);
            window.location.reload();
            return;
          }
        }
        // first sync for this account, or this browser is up to date
        upload();
        timer = setInterval(upload, UPLOAD_EVERY_MS);
        document.addEventListener("visibilitychange", onHide);
        flush = upload;
      })
      // e.g. user_settings table not created yet: stay local-only
      .catch((e) => console.error("settings sync:", e));

    return () => {
      cancelled = true;
      flush = null;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [userId]);
}
