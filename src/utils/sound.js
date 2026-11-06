// the completion chime, synthesized with Web Audio so there's no sound file
// to load. kept short and quiet: a small reward, not an alert.
let ctx = null;
function audio() {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  ctx ??= new Ctx();
  // browsers start the context suspended until a user gesture; completions
  // always follow a tap, so resuming here is allowed
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

// one note: a sine oscillator through a gain envelope (fast attack, exp decay)
function note(ac, { freq, start = 0, length, peak }) {
  const t = ac.currentTime + start;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(peak, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + length + 0.05);
}

// two rising notes
export function playChime() {
  const ac = audio();
  if (!ac) return;
  note(ac, { freq: 1318.5, length: 0.35, peak: 0.1 }); // E6
  note(ac, { freq: 1760, start: 0.09, length: 0.5, peak: 0.09 }); // A6
}
