import { useSyncExternalStore } from "react";
import { PACKS } from "../lib/themes";
import { createStore } from "./localStore";

// My Themes: the packs you added from the Themes page (Browse all themes),
// in the order you added them. Settings > Theme shows their themes. free
// packs (Classic) are always yours, so they're never stored or removable.
// until paid unlocks exist, adding is what unlocks. synced to the account
// like any other localStorage key (utils/settingsSync)
export const MY_THEME_PACKS_KEY = "myThemePacks";

const known = new Set(PACKS.map((p) => p.id));
export const isIncludedPack = (pack) => !pack.premium;

const store = createStore(MY_THEME_PACKS_KEY, (raw) => {
  try {
    const saved = JSON.parse(raw);
    // a retired pack drops out instead of rendering an empty section
    if (Array.isArray(saved)) return saved.filter((id) => known.has(id));
  } catch {
    /* fall through */
  }
  return [];
});

export function useMyThemes() {
  const added = useSyncExternalStore(store.subscribe, store.read);
  const hasPack = (pack) => isIncludedPack(pack) || added.includes(pack.id);
  const togglePack = (pack) => {
    if (isIncludedPack(pack)) return;
    store.write(
      added.includes(pack.id) ? added.filter((id) => id !== pack.id) : [...added, pack.id],
    );
  };
  // free packs first (in catalog order), then added ones as added
  const myPacks = [
    ...PACKS.filter(isIncludedPack),
    ...added.map((id) => PACKS.find((p) => p.id === id)),
  ];
  return { myPacks, hasPack, togglePack };
}
