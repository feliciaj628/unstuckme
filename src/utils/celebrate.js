import confetti from "canvas-confetti";
import { prefersReducedMotion } from "../providers/calm";
import { playChime } from "./sound";

const DEFAULTS = { particleCount: 60, spread: 120, origin: { y: 0.7 } };

// the one place celebrations fire. the chime has its own pref and plays
// even with confetti or motion off; confetti respects the Confetti pref and
// reduce motion
export function celebrate({ calm, prefs } = {}, options = DEFAULTS) {
  if (prefs?.completionChime) playChime();
  if (prefs?.confetti === false) return;
  if (prefersReducedMotion(calm)) return;
  confetti(options);
}
