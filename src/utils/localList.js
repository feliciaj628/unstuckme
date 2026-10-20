import { useEffect, useState } from "react";

// small localStorage-backed list hook for hub widgets (links, quotes, goals)
// items are { id, ... } objects; add() stamps a Date.now() id
export function useLocalList(key) {
  const [items, setItems] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(items));
  }, [key, items]);

  const add = (item) => setItems((l) => [...l, { id: Date.now(), ...item }]);
  const remove = (id) => setItems((l) => l.filter((x) => x.id !== id));
  const update = (id, changes) =>
    setItems((l) => l.map((x) => (x.id === id ? { ...x, ...changes } : x)));

  return { items, add, remove, update };
}
