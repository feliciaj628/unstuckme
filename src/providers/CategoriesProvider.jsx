import { useEffect, useState } from "react";
import { CATEGORIES_KEY, DEFAULT_CATEGORIES, CategoriesContext } from "./categories";
import { CATEGORY_EMOJIS } from "../utils/TaskConstants";

const EMOJIS_KEY = "categoryEmojis";
const FALLBACK_EMOJI = "🏷️";

function loadCategories() {
  try {
    const saved = JSON.parse(localStorage.getItem(CATEGORIES_KEY));
    if (Array.isArray(saved) && saved.length > 0) return saved;
  } catch {
    /* fall through */
  }
  return DEFAULT_CATEGORIES;
}

function loadEmojis() {
  try {
    const saved = JSON.parse(localStorage.getItem(EMOJIS_KEY));
    if (saved && typeof saved === "object" && !Array.isArray(saved)) {
      return { ...CATEGORY_EMOJIS, ...saved };
    }
  } catch {
    /* fall through */
  }
  return { ...CATEGORY_EMOJIS };
}

// onRename(oldName, newName) — caller migrates tasks pointing at the old name
export default function CategoriesProvider({ onRename, children }) {
  const [categories, setCategories] = useState(loadCategories);
  const [emojis, setEmojis] = useState(loadEmojis);

  useEffect(() => {
    localStorage.setItem(CATEGORIES_KEY, JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem(EMOJIS_KEY, JSON.stringify(emojis));
  }, [emojis]);

  const addCategory = (name) => {
    const trimmed = name.trim();
    if (!trimmed || categories.includes(trimmed)) return;
    setCategories([...categories, trimmed]);
  };

  const removeCategory = (name) => {
    setCategories(categories.filter((c) => c !== name));
    setEmojis((m) => {
      const next = { ...m };
      delete next[name];
      return next;
    });
  };

  // edit name and/or emoji; returns false on empty/duplicate name
  const updateCategory = (oldName, { name, emoji }) => {
    const trimmed = name.trim();
    if (!trimmed) return false;
    if (trimmed !== oldName && categories.includes(trimmed)) return false;
    if (trimmed !== oldName) {
      setCategories(categories.map((c) => (c === oldName ? trimmed : c)));
      onRename?.(oldName, trimmed);
    }
    setEmojis((m) => {
      const next = { ...m };
      delete next[oldName];
      const chosen =
        emoji?.trim() || m[oldName] || CATEGORY_EMOJIS[trimmed] || FALLBACK_EMOJI;
      next[trimmed] = chosen;
      return next;
    });
    return true;
  };

  const emojiFor = (name) => emojis[name] || FALLBACK_EMOJI;

  return (
    <CategoriesContext.Provider
      value={{ categories, emojis, emojiFor, addCategory, removeCategory, updateCategory }}
    >
      {children}
    </CategoriesContext.Provider>
  );
}
