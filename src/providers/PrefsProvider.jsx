import { useState } from "react";
import { PREF_DEFAULTS, PrefsContext } from "./prefs";

const PREFS_KEY = "app-prefs";

// module scope: localStorage reads aren't pure, keep out of render
function loadPrefs() {
  try {
    const saved = JSON.parse(localStorage.getItem(PREFS_KEY));
    if (saved && typeof saved === "object") return { ...PREF_DEFAULTS, ...saved };
  } catch {
    /* fall through */
  }
  return PREF_DEFAULTS;
}

export default function PrefsProvider({ children }) {
  const [prefs, setPrefs] = useState(loadPrefs);

  const setPref = (id, value) => {
    const next = { ...prefs, [id]: value };
    setPrefs(next);
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(next));
    } catch {
      /* private mode etc. */
    }
  };

  return (
    <PrefsContext.Provider value={{ ...prefs, setPref }}>
      {children}
    </PrefsContext.Provider>
  );
}
