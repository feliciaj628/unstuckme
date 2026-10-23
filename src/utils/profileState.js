import { useCallback, useEffect, useState } from "react";

// layout state with two saved copies: the regular one and Calm Mode's.
// the regular copy keeps the original key; calm's gets a ":calm" suffix.
// both are plain localStorage keys, so settingsSync mirrors them to the account
export const profileKey = (base, profile) =>
  profile === "calm" ? `${base}:calm` : base;

// like useState, but switching `profile` swaps in that profile's saved copy
// (load(profile) supplies it, with that profile's defaults), and every change
// is written back to the copy it belongs to
export function useProfileState(profile, baseKey, load, serialize = JSON.stringify) {
  const [state, setState] = useState(() => ({ profile, value: load(profile) }));
  let current = state;
  if (state.profile !== profile) {
    current = { profile, value: load(profile) };
    setState(current);
  }

  useEffect(() => {
    try {
      localStorage.setItem(profileKey(baseKey, state.profile), serialize(state.value));
    } catch {
      /* private mode etc. */
    }
  }, [state, baseKey, serialize]);

  const set = useCallback(
    (next) =>
      setState((s) => ({
        profile: s.profile,
        value: typeof next === "function" ? next(s.value) : next,
      })),
    [],
  );

  return [current.value, set];
}
