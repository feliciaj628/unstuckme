import { createContext, useContext } from "react";

export const CalmContext = createContext({ on: false, options: {} });

export function useCalm() {
  return useContext(CalmContext);
}

// true when the feature is active: master switch on + option on
// (unset options default to on while calm mode is on)
export function calmFlag(calm, option) {
  if (!calm?.on) return false;
  return calm.options?.[option] !== false;
}

// calm's reduce-motion option or the OS "reduce motion" setting
export function prefersReducedMotion(calm) {
  if (calmFlag(calm, "reduceMotion")) return true;
  return (
    typeof window !== "undefined" &&
    !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}
