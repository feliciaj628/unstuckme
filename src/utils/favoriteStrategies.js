import { useEffect, useState } from "react";
import { START_NEEDS } from "./StartNeeds";

export const FAVORITES_KEY = "favoriteStrategies";

export function loadFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem(FAVORITES_KEY));
    if (Array.isArray(saved)) {
      const ids = new Set(START_NEEDS.map((n) => n.id));
      return saved.filter((id) => ids.has(id));
    }
  } catch {
    /* fall through */
  }
  return [];
}

export function useFavoriteStrategies() {
  const [favorites, setFavorites] = useState(loadFavorites);

  useEffect(() => {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  }, [favorites]);

  const toggleFavorite = (id) =>
    setFavorites((f) =>
      f.includes(id) ? f.filter((x) => x !== id) : [...f, id],
    );

  const pinned = favorites
    .map((id) => START_NEEDS.find((n) => n.id === id))
    .filter(Boolean);

  return { favorites, pinned, toggleFavorite };
}
