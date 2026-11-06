import { createContext, useContext } from "react";

// general app preferences (not theme/calm). defaults apply to anything the
// user hasn't set yet, so new prefs can be added without migrating storage.
export const PREF_DEFAULTS = {
  confirmComplete: true, // ask "Mark done?" before checking a task off
  confetti: true, // celebrate completed tasks
  completionChime: false, // play a soft chime on completion (utils/sound.js)
  stacking: true, // log a task several times ("Drink water ×3")
  migraineCheck: false, // optional daily migraine check-in
  moodCheck: false, // optional daily mood check-in
};

export const PrefsContext = createContext({
  ...PREF_DEFAULTS,
  setPref: () => {},
});

export function usePrefs() {
  return useContext(PrefsContext);
}
