export const VARIANTS = [
  { id: "faded", name: "Faded" },
  { id: "balanced", name: "Balanced" },
  { id: "vivid", name: "Vivid" },
];

// order = display order; premium themes render under a divider at the
// bottom - they'll gate on a subscription later
export const PREMIUM_THEMES = ["forest", "dusk", "aurora", "starry", "abyss", "deepblue", "nebula", "moonlit", "winter", "lumen", "twilight", "pinksunset", "paper", "boneyard", "witchy", "haunted", "cobweb"];

// seasonal collections: listed in their own section below free/premium and
// kept out of those lists. themes stay in THEMES (so saved picks still
// apply) and keep their premium flag for when gating lands.
export const SEASONS = [
  { id: "halloween", name: "Halloween", themes: ["boneyard", "pumpkinpatch", "witchy", "cobweb", "haunted", "candycorn"] },
  { id: "winter", name: "Winter", themes: ["winter"] },
];

export const THEMES = [
  { id: "ocean", name: "Sky Blue", bg: "#88b0ec", card: "rgba(219,234,254,0.5)", button: "#5d52a2" },
  { id: "wisteria", name: "Grape Soda", bg: "#a883c9", card: "rgba(232,222,244,0.5)", button: "#6a4bab" },
  { id: "sakura", name: "Bubblegum", bg: "#dd8fbd", card: "rgba(246,224,240,0.5)", button: "#983971" },
  { id: "matcha", name: "Matcha", bg: "#8fb87a", card: "rgba(226,238,218,0.5)", button: "#2c6a2e" },
  { id: "lavender", name: "Lavender", bg: "linear-gradient(160deg,#ebe3f7,#b9a6e0 55%,#a894d6)", card: "rgba(245,240,252,0.55)", button: "#7b3f8c" },
  { id: "periwinkle", name: "Periwinkle", bg: "linear-gradient(160deg,#e6e9fd,#aab4f2 55%,#97a1ea)", card: "rgba(243,245,255,0.6)", button: "#3f4cb5" },
  { id: "blossom", name: "Blossom", bg: "linear-gradient(160deg,#fff6f9,#f6d3e1 55%,#efbcd1)", card: "rgba(255,248,251,0.66)", button: "#b8376e" },
  { id: "frost", name: "Frost", bg: "#cfe2ee", card: "rgba(246,251,255,0.6)", button: "#6ba3cc" },
  { id: "meadow", name: "Meadow", bg: "#a8cc92", card: "rgba(246,250,240,0.6)", button: "#689d59" },
  { id: "shortcake", name: "Strawberry Shortcake", bg: "linear-gradient(160deg,#fff4ea 10%,#f6c3cd 55%,#ec94a8)", card: "rgba(255,250,244,0.72)", button: "#c8284a" },
  { id: "lagoon", name: "Sea Glass", bg: "linear-gradient(160deg,#e2f6f3,#8fd3cf 55%,#6cc1c3)", card: "rgba(238,250,248,0.6)", button: "#00646a" },
  { id: "celadon", name: "Celadon", bg: "linear-gradient(160deg,#e0ebe3,#cfe0d5)", card: "rgba(248,252,249,0.62)", button: "#2b6854" },
  { id: "rose", name: "Rosé", bg: "linear-gradient(160deg,#fbefe9,#eec9c3 55%,#e2aca6)", card: "rgba(255,249,246,0.64)", button: "#8e2945" },
  { id: "paper", name: "Paper", bg: "linear-gradient(160deg,#f5efe0,#ece4d2)", card: "rgba(251,248,238,0.7)", button: "#375799" },
  { id: "deepblue", name: "Deep Blue", bg: "#14486e", card: "rgba(26,60,92,0.6)", button: "#6cb8f0" },
  { id: "night", name: "Night", bg: "#1e293b", card: "rgba(51,65,85,0.6)", button: "#9185db" },
  { id: "forest", name: "Forest", bg: "#21483a", card: "rgba(40,78,64,0.6)", button: "#5fbf8f" },
  { id: "dusk", name: "Dusk", bg: "#1f1630", card: "rgba(43,32,63,0.6)", button: "#cf94c0" },
  { id: "starry", name: "Starry Night", bg: "#14204a", card: "rgba(28,40,84,0.6)", button: "#e8c46a" },
  { id: "abyss", name: "Abyss", bg: "#0a4550", card: "rgba(20,62,74,0.6)", button: "#4de0c8" },
  { id: "nebula", name: "Nebula", bg: "#3a1f4d", card: "rgba(48,28,66,0.6)", button: "#a97ef5" },
  { id: "moonlit", name: "Moonlit", bg: "#26365c", card: "rgba(36,50,84,0.6)", button: "#c9d8f0" },
  { id: "winter", name: "Winter Night", bg: "#2b3d55", card: "rgba(40,55,78,0.6)", button: "#9fd0f0" },
  { id: "lumen", name: "Emberlight", bg: "#3d2f3f", card: "rgba(52,40,56,0.6)", button: "#f0a860" },
  { id: "twilight", name: "Twilight", bg: "#4a2c6e", card: "rgba(52,34,80,0.6)", button: "#c09ae8" },
  // id isn't "sunset": that's a legacy alias migrated to twilight
  { id: "pinksunset", name: "Pink Sunset", bg: "linear-gradient(180deg,#6a3a86,#e0628e 50%,#ffb070)", card: "rgba(255,242,245,0.74)", button: "#c2305f" },
  { id: "boneyard", name: "Boneyard", bg: "linear-gradient(160deg,#121016,#1f1c24 50%,#2c2733)", card: "rgba(38,34,44,0.62)", button: "#e2d6b8" },
  { id: "pumpkinpatch", name: "Pumpkin Patch", bg: "linear-gradient(160deg,#f8f1e4,#efe4d0 55%,#e6d6bc)", card: "rgba(255,250,241,0.74)", button: "#b0491a" },
  { id: "witchy", name: "Witch's Brew", bg: "linear-gradient(160deg,#140a22,#2a1640 50%,#3a1f52)", card: "rgba(44,26,64,0.6)", button: "#8fdc6a" },
  { id: "cobweb", name: "Cobweb", bg: "linear-gradient(160deg,#efedf2,#dcd8e0 55%,#cbc6d2)", card: "rgba(250,249,252,0.68)", button: "#8e1f3a" },
  { id: "haunted", name: "Haunted", bg: "linear-gradient(160deg,#0f171d,#1c2a33 50%,#283a44)", card: "rgba(32,46,56,0.6)", button: "#9fdfe6" },
  { id: "candycorn", name: "Candy Corn", bg: "linear-gradient(180deg,#fff6e2,#ffd27a 50%,#f6a04d)", card: "rgba(255,251,242,0.74)", button: "#b9500e" },
  { id: "aurora", name: "Aurora", bg: "linear-gradient(160deg,#070b1e 20%,#1f9e78 55%,#6a4fc9 80%,#0b1430)", card: "rgba(16,26,54,0.55)", button: "#9b79fe" },
];

// premium fonts render under a divider like the themes
export const PREMIUM_FONTS = ["regal", "novel", "luxe"];

// families/weights live in App.css under [data-font="…"]; previews scope
// them by setting data-font on the preview element
export const FONTS = [
  { id: "fun", name: "Fun", desc: "Chewy + Nunito" },
  { id: "playful", name: "Playful", desc: "Fredoka + Nunito" },
  { id: "modern", name: "Modern", desc: "Bricolage Grotesque + Inter" },
  { id: "elegant", name: "Elegant", desc: "Fraunces + Figtree" },
  { id: "rounded", name: "Rounded", desc: "Quicksand + DM Sans" },
  { id: "script", name: "Script", desc: "Dancing Script + Figtree" },
  { id: "regal", name: "Regal", desc: "Cinzel + Manrope" },
  { id: "novel", name: "Novel", desc: "Lora Italic + DM Sans" },
  { id: "luxe", name: "Luxe", desc: "Marcellus + Figtree" },
];

const FONT_KEY = "app-font";
const THEME_KEY = "app-theme";
const VARIANT_KEY = "app-theme-variant";
const CALM_KEY = "app-calm";
export function applyFont(id) {
  document.documentElement.dataset.font = id;
  try {
    localStorage.setItem(FONT_KEY, id);
  } catch {
    /* private mode etc. */
  }
}

export function applyTheme(theme, variant) {
  // deleted/renamed themes fall back to frost instead of rendering unstyled
  const valid = THEMES.some((t) => t.id === theme) ? theme : "frost";
  document.documentElement.dataset.theme = valid;
  document.documentElement.dataset.variant = variant;
  try {
    localStorage.setItem(THEME_KEY, theme);
    localStorage.setItem(VARIANT_KEY, variant);
  } catch {
    /* private mode etc. */
  }
}

// retired/renamed theme ids -> their replacement. exact matches only:
// substring replaces used to mangle live ids ("pinksunset" became
// "sakuratwilight", "paper" became "frost").
const THEME_ALIASES = {
  purple: "wisteria",
  pink: "sakura",
  mint: "matcha",
  peach: "blossom",
  clementine: "blossom",
  lemonade: "blossom",
  apricot: "blossom",
  stone: "frost",
  pebble: "frost",
  oatmilk: "frost",
  cloud: "frost",
  porcelain: "frost",
  marble: "frost",
  pearl: "frost",
  blanket: "frost",
  coffee: "frost",
  sunset: "twilight",
  terracotta: "blossom",
  mocha: "frost",
};

export function currentSettings() {
  try {
    const saved = localStorage.getItem(THEME_KEY) || "frost";
    return {
      theme: THEME_ALIASES[saved] ?? saved,
      variant: localStorage.getItem(VARIANT_KEY) || "balanced",
      font: localStorage.getItem(FONT_KEY) || "fun",
    };
  } catch {
    return { theme: "frost", variant: "balanced", font: "fun" };
  }
}

// calm mode: on/off + optional fine-grained toggles under it
export const CALM_OPTIONS = [
  { id: "reduceMotion", label: "Reduce motion", desc: "No confetti, no spinning wheel" },
  { id: "hideNumbers", label: "Hide counts", desc: "No totals like \"(12)\" in headings" },
  { id: "limitList", label: "Limit the list", desc: "Show only the first 3 goals" },
  { id: "simpleRows", label: "Simpler rows", desc: "No chips or subtask counts; check off instantly" },
  { id: "quietMeta", label: "Quiet meta", desc: "Hide difficulty, priority, time bits under tasks" },
  { id: "focusMode", label: "Focus mode", desc: "Only the pinned goal shows until it's done" },
  { id: "hideStats", label: "Hide the stats bar", desc: "No today / this week counts bar on My Hub" },
];

export function applyCalm(calm) {
  // calm = boolean on master switch, or object { on, options: {...} }
  const on = typeof calm === "boolean" ? calm : calm?.on;
  document.documentElement.dataset.calm = on ? "true" : "false";
  try {
    localStorage.setItem(CALM_KEY, JSON.stringify(calm));
  } catch {
    /* private mode etc. */
  }
}

export function currentCalm() {
  try {
    const saved = JSON.parse(localStorage.getItem(CALM_KEY));
    if (saved === true || saved?.on) {
      return { on: true, options: saved?.options || {} };
    }
    return { on: false, options: {} };
  } catch {
    return { on: false, options: {} };
  }
}
