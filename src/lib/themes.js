export const VARIANTS = [
  { id: "faded", name: "Faded" },
  { id: "balanced", name: "Balanced" },
  { id: "vivid", name: "Vivid" },
];

// order = display order; premium themes render under a divider at the
// bottom - they'll gate on a subscription later
export const PREMIUM_THEMES = ["forest", "dusk", "aurora", "constellations", "milkyway", "starlake", "meteor", "abyss", "deepblue", "nebula", "moonlit", "winter", "lumen", "pinksunset", "sunbeam", "opal", "bubblebath", "nacre", "honeycomb", "prism", "silk", "oilslick", "neonrim", "boneyard", "witchy", "haunted"];

// premium collections: related premium themes grouped into their own
// labelled pack in the picker, ahead of the leftover Premium pack. ids must
// also be in PREMIUM_THEMES.
export const PREMIUM_COLLECTIONS = [
  { id: "nightsky", name: "Night Sky", themes: ["moonlit", "nebula", "dusk", "constellations", "milkyway", "starlake", "meteor", "aurora"] },
  { id: "iridescent", name: "Iridescent", themes: ["opal", "nacre", "prism", "bubblebath", "silk", "oilslick", "neonrim"] },
  { id: "depths", name: "Depths", themes: ["deepblue", "abyss", "forest"] },
  { id: "goldenhour", name: "Golden Hour", themes: ["sunbeam", "honeycomb", "pinksunset", "lumen"] },
];

// seasonal collections: listed in their own section below free/premium and
// kept out of those lists. themes stay in THEMES (so saved picks still
// apply) and keep their premium flag for when gating lands.
export const SEASONS = [
  { id: "halloween", name: "Halloween", themes: ["boneyard", "witchy", "haunted", "candycorn"] },
  { id: "winter", name: "Winter", themes: ["winter", "snowfall", "gingerbread", "candycane", "evergreen"] },
];

// dark: light-on-dark theme (sets data-dark: dark variant mixes, light
// status colors, color-scheme). starry: shares the star field (data-starry).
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
  { id: "lagoon", name: "Sea Glass", bg: "linear-gradient(160deg,#e2f6f3,#8fd3cf 55%,#6cc1c3)", card: "rgba(238,250,248,0.6)", button: "#00646a" },
  { id: "celadon", name: "Celadon", bg: "linear-gradient(160deg,#e0ebe3,#cfe0d5)", card: "rgba(248,252,249,0.62)", button: "#2b6854" },
  { id: "rose", name: "Rosé", bg: "linear-gradient(160deg,#fbefe9,#eec9c3 55%,#e2aca6)", card: "rgba(255,249,246,0.64)", button: "#8e2945" },
  { id: "seasalt", name: "Sea Salt", bg: "linear-gradient(160deg,#f2fbfb,#cfeceb 55%,#a7d8d8)", card: "rgba(247,253,253,0.64)", button: "#1d6670" },
  { id: "deepblue", name: "Deep Blue", bg: "#14486e", card: "rgba(26,60,92,0.6)", button: "#6cb8f0", dark: true },
  { id: "night", name: "Night", bg: "#1e293b", card: "rgba(51,65,85,0.6)", button: "#9185db", dark: true },
  { id: "forest", name: "Forest", bg: "#21483a", card: "rgba(40,78,64,0.6)", button: "#5fbf8f", dark: true },
  { id: "dusk", name: "Dusk", bg: "#1f1630", card: "rgba(43,32,63,0.6)", button: "#cf94c0", dark: true, starry: true },
  { id: "constellations", name: "Constellations", bg: "linear-gradient(160deg,#070c22,#121c42 55%,#1c2a5c)", card: "rgba(24,34,74,0.6)", button: "#e8c46a", dark: true, starry: true },
  { id: "milkyway", name: "Milky Way", bg: "linear-gradient(160deg,#05060e,#0d0f20 55%,#1a1830)", card: "rgba(24,24,42,0.6)", button: "#e6a6b8", dark: true, starry: true },
  { id: "starlake", name: "Starlit Lake", bg: "linear-gradient(180deg,#050b16,#0c1c30 60%,#12304a)", card: "rgba(20,36,54,0.6)", button: "#9fd3e6", dark: true, starry: true },
  { id: "meteor", name: "Meteor Shower", bg: "linear-gradient(160deg,#060a1c,#0f1634 55%,#1b2350)", card: "rgba(22,30,64,0.6)", button: "#ffb07a", dark: true, starry: true },
  { id: "abyss", name: "Abyss", bg: "#0a4550", card: "rgba(20,62,74,0.6)", button: "#4de0c8", dark: true },
  { id: "nebula", name: "Nebula", bg: "#3a1f4d", card: "rgba(48,28,66,0.6)", button: "#a97ef5", dark: true, starry: true },
  { id: "moonlit", name: "Moonlit", bg: "#26365c", card: "rgba(36,50,84,0.6)", button: "#c9d8f0", dark: true, starry: true },
  { id: "snowfall", name: "Snowfall", bg: "linear-gradient(160deg,#c9def0,#dcebf7 55%,#f6fafd)", card: "rgba(250,253,255,0.62)", button: "#2f5f93" },
  { id: "gingerbread", name: "Gingerbread", bg: "linear-gradient(160deg,#f3dcc0,#d9a878 55%,#bd8152)", card: "rgba(255,248,236,0.72)", button: "#9c3b22" },
  { id: "candycane", name: "Candy Cane", bg: "linear-gradient(180deg,#c81e3a 0 12%,#fff 12% 20%,#c81e3a 20% 28%,#ffffff 28% 60%,#f9e1e5)", card: "rgba(255,255,255,0.85)", button: "#c81e3a" },
  { id: "evergreen", name: "Evergreen", bg: "linear-gradient(160deg,#0b1a13,#173528 55%,#22473a)", card: "rgba(28,58,44,0.6)", button: "#e3b85c", dark: true },
  { id: "winter", name: "Winter Night", bg: "#2b3d55", card: "rgba(40,55,78,0.6)", button: "#9fd0f0", dark: true, starry: true },
  { id: "lumen", name: "Emberlight", bg: "#3d2f3f", card: "rgba(52,40,56,0.6)", button: "#f0a860", dark: true },
  // id isn't "sunset": that's a legacy alias (migrates to dusk)
  { id: "pinksunset", name: "Pink Sunset", bg: "linear-gradient(180deg,#6a3a86,#e0628e 50%,#ffb070)", card: "rgba(255,242,245,0.74)", button: "#c2305f" },
  { id: "sunbeam", name: "Sunbeam", bg: "linear-gradient(160deg,#fbecc8,#efd29a 55%,#dcaa5e)", card: "rgba(255,250,238,0.66)", button: "#9a5a12" },
  { id: "opal", name: "Opal", bg: "linear-gradient(160deg,#fbfaf8,#ece8f2 55%,#dfe6ef)", card: "rgba(255,255,255,0.6)", button: "#6b5aa8" },
  { id: "bubblebath", name: "Bubble Bath", bg: "linear-gradient(160deg,#f3f3fd,#d9dcf3 55%,#bcc0ea)", card: "rgba(250,250,255,0.64)", button: "#5d52b5" },
  { id: "nacre", name: "Mother of Pearl", bg: "linear-gradient(160deg,#fbf8f2,#efe8dc 55%,#e2d8c8)", card: "rgba(255,253,249,0.62)", button: "#6e5a4a" },
  { id: "honeycomb", name: "Honeycomb", bg: "linear-gradient(160deg,#fff7e6,#f6e2b3 55%,#ebc777)", card: "rgba(255,251,240,0.64)", button: "#94600a" },
  { id: "prism", name: "Prism", bg: "linear-gradient(160deg,#ffffff,#f1f2f7 55%,#e4e6f0)", card: "rgba(255,255,255,0.64)", button: "#4b4fb0" },
  { id: "silk", name: "Silk", bg: "linear-gradient(160deg,#fcf4ec,#f1ddd0 55%,#e3c2ae)", card: "rgba(255,250,246,0.64)", button: "#8f5442" },
  { id: "neonrim", name: "Neon Edge", bg: "linear-gradient(160deg,#050507,#0c0b10 55%,#111017)", card: "rgba(30,28,38,0.6)", button: "#b48cff", dark: true },
  { id: "oilslick", name: "Oil Slick", bg: "linear-gradient(160deg,#050507,#0c0b10 55%,#111017)", card: "rgba(30,28,38,0.6)", button: "#b48cff", dark: true },
  { id: "boneyard", name: "Boneyard", bg: "linear-gradient(160deg,#121016,#1f1c24 50%,#2c2733)", card: "rgba(38,34,44,0.62)", button: "#e2d6b8", dark: true },
  { id: "witchy", name: "Witch's Brew", bg: "linear-gradient(160deg,#140a22,#2a1640 50%,#3a1f52)", card: "rgba(44,26,64,0.6)", button: "#8fdc6a", dark: true, starry: true },
  { id: "haunted", name: "Haunted", bg: "linear-gradient(160deg,#0f171d,#1c2a33 50%,#283a44)", card: "rgba(32,46,56,0.6)", button: "#9fdfe6", dark: true },
  { id: "candycorn", name: "Candy Corn", bg: "linear-gradient(180deg,#fff6e2,#ffd27a 50%,#f6a04d)", card: "rgba(255,251,242,0.74)", button: "#b9500e" },
  { id: "aurora", name: "Aurora", bg: "linear-gradient(160deg,#070b1e 20%,#1f9e78 55%,#6a4fc9 80%,#0b1430)", card: "rgba(16,26,54,0.55)", button: "#9b79fe", dark: true, starry: true },
];

// premium fonts render under a divider like the themes
export const PREMIUM_FONTS = ["regal", "novel", "luxe"];

// families/weights live in App.css under [data-font="…"]; previews scope
// them by setting data-font on the preview element. `families` are google
// fonts css2 specs; only the active pair loads up front.
export const FONTS = [
  { id: "fun", name: "Fun", desc: "Chewy + Nunito", families: ["Chewy", "Nunito:wght@400;500;600;700;800"] },
  { id: "playful", name: "Playful", desc: "Fredoka + Nunito", families: ["Fredoka:wght@600", "Nunito:wght@400;500;600;700;800"] },
  { id: "modern", name: "Modern", desc: "Bricolage Grotesque + Inter", families: ["Bricolage+Grotesque:opsz,wght@12..96,700", "Inter:wght@400;500;600;700"] },
  { id: "elegant", name: "Elegant", desc: "Fraunces + Figtree", families: ["Fraunces:opsz,wght@9..144,600", "Figtree:wght@400;500;600;700"] },
  { id: "rounded", name: "Rounded", desc: "Quicksand + DM Sans", families: ["Quicksand:wght@700", "DM+Sans:wght@400;500;600;700"] },
  { id: "script", name: "Script", desc: "Dancing Script + Figtree", families: ["Dancing+Script:wght@700", "Figtree:wght@400;500;600;700"] },
  { id: "regal", name: "Regal", desc: "Cinzel + Manrope", families: ["Cinzel:wght@700", "Manrope:wght@400;500;600;700"] },
  { id: "novel", name: "Novel", desc: "Lora Italic + DM Sans", families: ["Lora:ital,wght@1,600", "DM+Sans:wght@400;500;600;700"] },
  { id: "luxe", name: "Luxe", desc: "Marcellus + Figtree", families: ["Marcellus", "Figtree:wght@400;500;600;700"] },
];

const FONT_KEY = "app-font";
const TEXT_SIZE_KEY = "app-text-size";
const THEME_KEY = "app-theme";
const VARIANT_KEY = "app-theme-variant";
const CALM_KEY = "app-calm";

function fontHref(families) {
  const unique = [...new Set(families)];
  return `https://fonts.googleapis.com/css2?${unique.map((f) => `family=${f}`).join("&")}&display=swap`;
}

// one <link> per slot, swapped in place when the pick changes
function setFontLink(slot, href) {
  let link = document.getElementById(slot);
  if (!link) {
    link = document.createElement("link");
    link.id = slot;
    link.rel = "stylesheet";
    document.head.appendChild(link);
  }
  if (link.getAttribute("href") !== href) link.href = href;
}

// settings font picker: load every pair so the preview cards render
export function loadAllFontPreviews() {
  setFontLink("font-previews", fontHref(FONTS.flatMap((f) => f.families)));
}

export function applyFont(id) {
  const font = FONTS.find((f) => f.id === id) ?? FONTS.find((f) => f.id === "elegant");
  document.documentElement.dataset.font = font.id;
  setFontLink("font-active", fontHref(font.families));
  try {
    localStorage.setItem(FONT_KEY, font.id);
  } catch {
    /* private mode etc. */
  }
}

// whole-app text scale: sets the root font size, so every rem-based size
// (Tailwind text, spacing, radii) grows or shrinks together. CSS lives under
// html[data-text-size] in App.css
export const TEXT_SIZES = [
  { id: "small", label: "Small" },
  { id: "default", label: "Default" },
  { id: "large", label: "Large" },
  { id: "xl", label: "Extra large" },
];

export function applyTextSize(id) {
  const size = TEXT_SIZES.find((s) => s.id === id) ?? TEXT_SIZES[1];
  document.documentElement.dataset.textSize = size.id;
  try {
    localStorage.setItem(TEXT_SIZE_KEY, size.id);
  } catch {
    /* private mode etc. */
  }
}

export function applyTheme(theme, variant) {
  // deleted/renamed themes fall back to frost instead of rendering unstyled
  const entry = THEMES.find((t) => t.id === theme) ?? THEMES.find((t) => t.id === "frost");
  const root = document.documentElement;
  root.dataset.theme = entry.id;
  root.dataset.variant = variant;
  root.toggleAttribute("data-dark", !!entry.dark);
  root.toggleAttribute("data-starry", !!entry.starry);
  root.style.colorScheme = entry.dark ? "dark" : "light";
  // mobile browser bar matches the theme (first color of the swatch)
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = entry.bg.match(/#[0-9a-f]{3,8}/i)?.[0] ?? "#cfe2ee";
  try {
    localStorage.setItem(THEME_KEY, entry.id);
    localStorage.setItem(VARIANT_KEY, variant);
  } catch {
    /* private mode etc. */
  }
}

// retired/renamed theme ids -> their replacement. exact matches only:
// substring replaces used to mangle live ids ("pinksunset" became
// "sakuratwilight").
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
  sunset: "dusk",
  twilight: "dusk",
  pumpkinpatch: "frost",
  cobweb: "frost",
  mocha: "frost",
  shortcake: "blossom",
  paper: "frost",
  spa: "celadon",
  fog: "opal",
  rainforest: "forest",
  cavern: "abyss",
  oilfilm: "oilslick",
  oilfoil: "oilslick",
  oilrim: "neonrim",
  rainy: "frost",
  glasshouse: "celadon",
  watercolor: "frost",
  koi: "lagoon",
  starry: "constellations",
  eclipse: "meteor",
  city: "meteor",
};

export function currentSettings() {
  try {
    const saved = localStorage.getItem(THEME_KEY) || "frost";
    return {
      theme: THEME_ALIASES[saved] ?? saved,
      variant: localStorage.getItem(VARIANT_KEY) || "balanced",
      font: localStorage.getItem(FONT_KEY) || "elegant",
      textSize: localStorage.getItem(TEXT_SIZE_KEY) || "default",
    };
  } catch {
    return { theme: "frost", variant: "balanced", font: "elegant", textSize: "default" };
  }
}

// calm mode: on/off + optional fine-grained toggles under it
export const CALM_OPTIONS = [
  { id: "reduceMotion", label: "Reduce motion", desc: "Skip animations and spinning wheel" },
  { id: "hideNumbers", label: "Hide counts", desc: "No totals like \"(12)\" in headings" },
  { id: "limitList", label: "Limit the list", desc: "Show only the first 3 goals" },
  { id: "simpleRows", label: "Simpler rows", desc: "No chips or subtask counts; check off instantly" },
  { id: "quietMeta", label: "Quiet meta", desc: "Hide difficulty, priority, time bits under tasks" },
  { id: "focusMode", label: "Focus mode", desc: "Only the pinned goal shows until it's done" },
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
