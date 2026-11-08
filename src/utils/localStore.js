// a tiny localStorage-backed store for state several components share (use
// with useSyncExternalStore): every reader sees one value, and a write
// notifies all of them. snapshots are cached by the raw string, so the value
// stays the same object until it really changes. settings sync mirrors the
// key to the account like any other localStorage key (utils/settingsSync)
export function createStore(key, parse) {
  const listeners = new Set();
  let raw;
  let value;
  const read = () => {
    const next = localStorage.getItem(key);
    if (value === undefined || next !== raw) {
      raw = next;
      value = parse(next);
    }
    return value;
  };
  const notify = () => listeners.forEach((l) => l());
  const subscribe = (listener) => {
    listeners.add(listener);
    // another tab (or settings sync) changed it
    const onStorage = (e) => e.key === key && listener();
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  };
  const write = (next) => {
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* private mode etc. */
    }
    notify();
  };
  return { read, subscribe, write };
}
