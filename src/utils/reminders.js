import { useEffect, useState, useSyncExternalStore } from "react";
import { createStore } from "./localStore";
import { localDateKey } from "./dates";
import { newId } from "./ids";

// reminders: { id, text, date ("YYYY-MM-DD" or ""), time ("HH:mm" or ""),
// seen }. a time with no date means today. seen: its "due now" banner was
// dismissed (the card keeps highlighting it until it's ticked off, which
// deletes it). shared by the Hub card and the app-wide banner, so it's one
// store rather than a useLocalList per component. synced to the account
// like any other localStorage key (utils/settingsSync)
export const REMINDERS_KEY = "hubReminders";

const store = createStore(REMINDERS_KEY, (raw) => {
  try {
    const saved = JSON.parse(raw);
    if (Array.isArray(saved)) return saved.filter((r) => r && typeof r.text === "string");
  } catch {
    /* fall through */
  }
  return [];
});

// when it's due: date-only reminders are due from the start of that day
export function dueAt(r) {
  return r.date ? new Date(`${r.date}T${r.time || "00:00"}`) : null;
}

export const isDue = (r, now) => {
  const at = dueAt(r);
  return !!at && at <= now;
};

// soonest first; undated ones last, newest of those last
export function sortReminders(list) {
  return [...list].sort((a, b) => {
    const da = dueAt(a);
    const db = dueAt(b);
    if (da && db) return da - db;
    if (da) return -1;
    if (db) return 1;
    return 0;
  });
}

// "Today 3:00 PM", "Tomorrow", "Fri, Nov 20 · 9:30 AM", "Yesterday"…
export function whenLabel(r, now) {
  const at = dueAt(r);
  if (!at) return "";
  const time = r.time
    ? at.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    : "";
  const dayDiff = Math.round(
    (new Date(at.toDateString()) - new Date(now.toDateString())) / 86400000,
  );
  const day =
    dayDiff === 0
      ? "Today"
      : dayDiff === 1
        ? "Tomorrow"
        : dayDiff === -1
          ? "Yesterday"
          : at.toLocaleDateString("en-US", {
              weekday: "short",
              month: "short",
              day: "numeric",
              ...(at.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}),
            });
  return time ? `${day} ${time}` : day;
}

export function useReminders() {
  const items = useSyncExternalStore(store.subscribe, store.read);
  // one that's already due as it's added ("today", or a time that's passed)
  // starts seen: no banner for something you just typed
  const add = ({ text, date = "", time = "" }) => {
    const r = { id: newId(), text, date: date || (time ? localDateKey() : ""), time };
    store.write([...items, { ...r, seen: isDue(r, new Date()) }]);
  };
  const remove = (id) => store.write(items.filter((r) => r.id !== id));
  // edits re-arm the banner: a new day/time gets its own "due now" note
  // unless it's already due (same rule as add)
  const update = (id, { text, date = "", time = "" }) =>
    store.write(
      items.map((x) => {
        if (x.id !== id) return x;
        const r = { ...x, text, date: date || (time ? localDateKey() : ""), time };
        const moved = r.date !== x.date || r.time !== x.time;
        return moved ? { ...r, seen: isDue(r, new Date()) } : r;
      }),
    );
  const markSeen = (id) =>
    store.write(items.map((r) => (r.id === id ? { ...r, seen: true } : r)));
  return { items, add, remove, update, markSeen };
}

// the current time, refreshed every 30s, so due states flip on their own
export function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30 * 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}
