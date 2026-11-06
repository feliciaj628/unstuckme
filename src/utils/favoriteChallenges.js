import { useEffect, useState } from "react";
import { CHALLENGES } from "../components/challenges/challengeData";

export const FAVORITE_CHALLENGES_KEY = "favoriteChallenges";

function loadFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem(FAVORITE_CHALLENGES_KEY));
    if (Array.isArray(saved)) {
      const ids = new Set(CHALLENGES.map((c) => c.id));
      return saved.filter((id) => ids.has(id));
    }
  } catch {
    /* fall through */
  }
  return [];
}

// challenges starred on the Challenges page; pinned ones show on the Hub's
// Favorite challenges card. pinned: the challenge objects, in pin order
export function useFavoriteChallenges() {
  const [favorites, setFavorites] = useState(loadFavorites);

  useEffect(() => {
    localStorage.setItem(FAVORITE_CHALLENGES_KEY, JSON.stringify(favorites));
  }, [favorites]);

  const toggleFavorite = (id) =>
    setFavorites((f) =>
      f.includes(id) ? f.filter((x) => x !== id) : [...f, id],
    );

  const pinned = favorites
    .map((id) => CHALLENGES.find((c) => c.id === id))
    .filter(Boolean);

  return { favorites, pinned, toggleFavorite };
}
