export const VARIANTS = [
  { id: "faded", name: "Faded" },
  { id: "balanced", name: "Balanced" },
  { id: "vivid", name: "Vivid" },
];

// the theme catalog: every theme belongs to exactly one pack, in display
// order. a pack is the unit that will be sold, so its id is stable (saved
// and synced data refer to it). premium: whether the pack is paid; free:
// themes inside a premium pack that stay free anyway. kind: "core" packs
// list first, then "seasonal" ones in calendar order. nothing is locked
// yet: isPremiumTheme / packOfTheme below are where ownership will plug in.
// ids avoid THEME_ALIASES keys ("lemonade", "rose" are taken), so some
// differ from their display names
export const PACKS = [
  { id: "classic", name: "Classic", kind: "core", premium: false, themes: ["ocean", "matcha", "lavender", "periwinkle", "blossom", "frost", "seaspray", "celadon", "night"] },
  { id: "nightsky", name: "Night Sky", kind: "core", premium: true, themes: ["moonlit", "nebula", "dusk", "constellations", "milkyway", "starlake", "meteor", "aurora"] },
  { id: "daysky", name: "Day Sky", kind: "core", premium: true, themes: ["dawn", "sunrise", "midday", "cumulus", "goldenafternoon", "pinksunset", "bluehour"] },
  { id: "iridescent", name: "Iridescent", kind: "core", premium: true, themes: ["opal", "bubblebath", "silk", "oilslick", "neonrim"] },
  { id: "depths", name: "Depths", kind: "core", premium: true, themes: ["forest", "abyss", "deepblue"] },
  // premium themes still waiting for a themed pack of their own
  { id: "more", name: "More", kind: "core", premium: true, themes: ["sunbeam", "honeycomb"] },
  { id: "spring", name: "Spring", kind: "seasonal", premium: true, themes: ["cherryrain", "tulipfield", "easterpastel", "aprilshowers"] },
  { id: "summer", name: "Summer", kind: "seasonal", premium: true, themes: ["beachday", "lemonadestand", "fireflynight", "poolparty"] },
  { id: "autumn", name: "Autumn", kind: "seasonal", premium: true, themes: ["maple", "rainycafe", "cozysweater", "lumen"] },
  { id: "halloween", name: "Halloween", kind: "seasonal", premium: true, free: ["candycorn"], themes: ["boneyard", "witchy", "haunted", "candycorn"] },
  { id: "winter", name: "Winter", kind: "seasonal", premium: true, free: ["snowfall", "gingerbread", "candycane", "evergreen"], themes: ["snowfall", "candycane", "gingerbread", "evergreen", "winter"] },
  { id: "valentines", name: "Valentine's", kind: "seasonal", premium: true, themes: ["sweetheart", "rosewater", "loveletter"] },
];

// dark: light-on-dark theme (sets data-dark: dark variant mixes, light
// status colors, color-scheme). starry: shares the star field (data-starry).
// daysky: shares the daytime sky layer, sun + drifting clouds (data-daysky).
export const THEMES = [
  { id: "ocean", name: "Sky Blue", bg: "linear-gradient(160deg,#c4e0ff,#9dccff 45%,#87beff)", card: "rgba(255,252,246,0.53)", button: "#3b6cbd" },
  { id: "matcha", name: "Matcha", bg: "linear-gradient(160deg,#d9ecc8,#bfdea3 45%,#a9d18d)", card: "rgba(254,251,242,0.54)", button: "#4b8244" },
  { id: "lavender", name: "Lavender", bg: "linear-gradient(160deg,#e2d6ff,#cdb7fc 45%,#bba0f5)", card: "rgba(255,252,255,0.54)", button: "#824ba2" },
  { id: "periwinkle", name: "Periwinkle", bg: "linear-gradient(160deg,#d1daff,#b2beff 45%,#9ca9ff)", card: "rgba(254,254,255,0.54)", button: "#4857ba" },
  { id: "blossom", name: "Blossom", bg: "linear-gradient(160deg,#ffe4ef,#fecfe2 45%,#fcc1da)", card: "rgba(255,247,250,0.53)", button: "#be4576" },
  { id: "frost", name: "Frost", bg: "linear-gradient(160deg,#abcde6,#a7cae5 45%,#aacce6)", card: "rgba(255,255,255,0.4)", button: "#74a8cf" },
  { id: "seaspray", name: "Sea Glass", bg: "linear-gradient(160deg,#c7efed,#a0e3e0 45%,#86d9d8)", card: "rgba(244,252,252,0.5)", button: "#256e75" },
  { id: "celadon", name: "Celadon", bg: "linear-gradient(160deg,#d5e8db,#cbe2d3 45%,#c0daca)", card: "rgba(249,252,249,0.5)", button: "#39705d" },
  { id: "deepblue", name: "Deep Blue", bg: "linear-gradient(160deg,#081826,#14486e 45%,#1a5a86)", card: "rgba(27,60,92,0.6)", button: "#76bcf1", dark: true },
  { id: "night", name: "Night", bg: "linear-gradient(160deg,#223149,#1a2941 45%,#213048)", card: "rgba(52,65,85,0.48)", button: "#978cde", dark: true },
  { id: "forest", name: "Forest", bg: "linear-gradient(160deg,#325548,#21483a 45%,#305446)", card: "rgba(40,78,63,0.6)", button: "#6ac396", dark: true },
  { id: "dusk", name: "Dusk", bg: "linear-gradient(160deg,#171021,#1f1630 45%,#2b1f42)", card: "rgba(43,32,63,0.6)", button: "#d29ac4", dark: true, starry: true },
  { id: "constellations", name: "Constellations", bg: "linear-gradient(160deg,#070c22,#121c42 45%,#1c2a5c)", card: "rgba(23,33,73,0.6)", button: "#e9c874", dark: true, starry: true },
  { id: "milkyway", name: "Milky Way", bg: "linear-gradient(160deg,#05060e,#0d0f20 45%,#1a1830)", card: "rgba(23,23,42,0.6)", button: "#e8abbc", dark: true, starry: true },
  { id: "starlake", name: "Starlit Lake", bg: "linear-gradient(160deg,#050b16,#0c1c30 45%,#12304a)", card: "rgba(20,37,53,0.6)", button: "#a5d6e8", dark: true, starry: true },
  { id: "meteor", name: "Meteor Shower", bg: "linear-gradient(160deg,#060a1c,#0f1634 45%,#1b2350)", card: "rgba(22,30,63,0.6)", button: "#ffb582", dark: true, starry: true },
  { id: "abyss", name: "Abyss", bg: "linear-gradient(160deg,#062b33,#0a4550 45%,#0e5a64)", card: "rgba(20,62,73,0.6)", button: "#5ee2cb", dark: true },
  { id: "nebula", name: "Nebula", bg: "linear-gradient(160deg,#160f2e,#3a1f4d 45%,#4d2a60)", card: "rgba(48,28,67,0.6)", button: "#ae86f6", dark: true, starry: true },
  { id: "moonlit", name: "Moonlit", bg: "linear-gradient(160deg,#131a2e,#26365c 45%,#34466e)", card: "rgba(37,50,83,0.6)", button: "#ccdaf1", dark: true, starry: true },
  { id: "snowfall", name: "Snowfall", bg: "linear-gradient(160deg,#c9def0,#dcebf7 45%,#f6fafd)", card: "rgba(250,253,255,0.62)", button: "#3b689a" },
  { id: "gingerbread", name: "Gingerbread", bg: "linear-gradient(160deg,#f3dcc0,#d9a878 45%,#bd8152)", card: "rgba(255,248,236,0.72)", button: "#a34730" },
  { id: "candycane", name: "Candy Cane", bg: "linear-gradient(180deg,#c81e3a 0 12%,#fff 12% 20%,#c81e3a 20% 28%,#ffffff 28%)", card: "rgba(255,255,255,0.85)", button: "#cd3545" },
  { id: "evergreen", name: "Evergreen", bg: "linear-gradient(160deg,#0b1a13,#173528 45%,#22473a)", card: "rgba(28,58,43,0.6)", button: "#e5bc68", dark: true },
  { id: "winter", name: "Winter Night", bg: "linear-gradient(160deg,#1a2436,#2b3d55 45%,#3a4e68)", card: "rgba(40,55,78,0.6)", button: "#a5d3f1", dark: true, starry: true },
  { id: "lumen", name: "Emberlight", bg: "linear-gradient(160deg,#4b3d4d,#3d2f3f 45%,#493c4b)", card: "rgba(52,40,57,0.6)", button: "#f1ad6b", dark: true },
  // id isn't "sunset": that's a legacy alias (migrates to dusk)
  { id: "pinksunset", name: "Pink Sunset", bg: "linear-gradient(160deg,#784790,#e678a0 45%,#ffbd88)", card: "rgba(255,242,246,0.74)", button: "#c74068", daysky: true },
  // day sky (the daytime counterpart to Night Sky). swatches are measured
  { id: "dawn", name: "Dawn", bg: "linear-gradient(160deg,#cbc0e7,#e7c8dc 45%,#fcd8c0)", card: "rgba(255,250,251,0.62)", button: "#70518c", daysky: true },
  { id: "sunrise", name: "Sunrise", bg: "linear-gradient(160deg,#f7cdb9,#f7aa8d 45%,#ffc67e)", card: "rgba(255,248,242,0.66)", button: "#a84029", daysky: true },
  { id: "midday", name: "Midday", bg: "linear-gradient(160deg,#58a2ec,#86c1f4 45%,#d3eafc)", card: "rgba(250,253,255,0.62)", button: "#235ea3", daysky: true },
  { id: "cumulus", name: "Cumulus", bg: "linear-gradient(160deg,#7cb6ec,#a9d1f5 45%,#e6f2fc)", card: "rgba(255,255,255,0.62)", button: "#30639c", daysky: true },
  { id: "goldenafternoon", name: "Golden Afternoon", bg: "linear-gradient(160deg,#f8e0ae,#f5c987 45%,#eeab6c)", card: "rgba(255,250,240,0.66)", button: "#8f5419", daysky: true },
  { id: "bluehour", name: "Blue Hour", bg: "linear-gradient(160deg,#121f42,#2a3f73 45%,#5a5b8b)", card: "rgba(28,42,80,0.62)", button: "#f3c193", dark: true, daysky: true },
  { id: "sunbeam", name: "Sunbeam", bg: "linear-gradient(160deg,#fbecc8,#efd29a 45%,#dcaa5e)", card: "rgba(255,250,238,0.66)", button: "#a06427" },
  { id: "opal", name: "Opal", bg: "linear-gradient(160deg,#fbfaf8,#ece8f2 45%,#dfe6ef)", card: "rgba(255,255,255,0.6)", button: "#7364ae" },
  { id: "bubblebath", name: "Bubble Bath", bg: "linear-gradient(160deg,#f3f3fd,#d9dcf3 45%,#bcc0ea)", card: "rgba(250,250,255,0.64)", button: "#655dba" },
  { id: "honeycomb", name: "Honeycomb", bg: "linear-gradient(160deg,#fff7e6,#f6e2b3 45%,#ebc777)", card: "rgba(255,250,239,0.64)", button: "#9b6923" },
  { id: "silk", name: "Silk", bg: "linear-gradient(160deg,#fcf4ec,#f1ddd0 45%,#e3c2ae)", card: "rgba(255,250,246,0.64)", button: "#965e4d" },
  { id: "neonrim", name: "Neon Edge", bg: "linear-gradient(160deg,#050507,#0c0b10 45%,#111017)", card: "rgba(20,18,26,1)", button: "#b893ff", dark: true },
  { id: "oilslick", name: "Oil Slick", bg: "linear-gradient(160deg,#050507,#0c0b10 45%,#111017)", card: "rgba(20,18,26,1)", button: "#b893ff", dark: true },
  { id: "boneyard", name: "Boneyard", bg: "linear-gradient(160deg,#121016,#1f1c24 45%,#2c2733)", card: "rgba(39,34,44,0.62)", button: "#e4d8bc", dark: true },
  { id: "witchy", name: "Witch's Brew", bg: "linear-gradient(160deg,#140a22,#2a1640 45%,#3a1f52)", card: "rgba(43,27,63,0.6)", button: "#96de74", dark: true, starry: true },
  { id: "haunted", name: "Haunted", bg: "linear-gradient(160deg,#0f171d,#1c2a33 45%,#283a44)", card: "rgba(32,47,57,0.6)", button: "#a5e1e8", dark: true },
  { id: "candycorn", name: "Candy Corn", bg: "linear-gradient(160deg,#fff6e2,#ffd27a 45%,#f6a04d)", card: "rgba(255,251,242,0.74)", button: "#be5b26" },
  { id: "aurora", name: "Aurora", bg: "linear-gradient(160deg,#070b1e 20%,#1f9e78 55%,#6a4fc9 80%,#0b1430)", card: "rgba(16,26,55,0.55)", button: "#a082ff", dark: true, starry: true },
  // seasonal packs (see PACKS). swatches are measured from the rendered theme
  { id: "cherryrain", name: "Cherry Rain", bg: "linear-gradient(160deg,#fff2f5,#f8d2dd 45%,#f1b3c6)", card: "rgba(255,248,250,0.64)", button: "#c23f6b" },
  { id: "tulipfield", name: "Tulip Field", bg: "linear-gradient(160deg,#fff4ec,#ffd9c7 45%,#cfe6b8)", card: "rgba(255,251,246,0.66)", button: "#c3463a" },
  { id: "easterpastel", name: "Easter Pastel", bg: "linear-gradient(160deg,#fdf8ff,#e7dcf8 45%,#d4efe2)", card: "rgba(255,253,255,0.64)", button: "#785bb2" },
  { id: "aprilshowers", name: "April Showers", bg: "linear-gradient(160deg,#eff5f9,#d3e1eb 45%,#b9cedd)", card: "rgba(250,253,255,0.62)", button: "#466e8e" },
  { id: "beachday", name: "Beach Day", bg: "linear-gradient(160deg,#e8f7fb,#bfe7f1 45%,#f2dfb6)", card: "rgba(255,252,244,0.66)", button: "#226978" },
  { id: "lemonadestand", name: "Lemonade", bg: "linear-gradient(160deg,#fffbe2,#fff0a8 45%,#ffdf78)", card: "rgba(255,254,244,0.68)", button: "#855a1b" },
  { id: "fireflynight", name: "Firefly Night", bg: "linear-gradient(160deg,#0b1612,#16291f 45%,#1f3a2c)", card: "rgba(26,46,36,0.62)", button: "#f1d26e", dark: true },
  { id: "poolparty", name: "Pool Party", bg: "linear-gradient(160deg,#e3fbff,#a9ecf6 45%,#74d8ec)", card: "rgba(248,255,255,0.64)", button: "#226b7c" },
  { id: "maple", name: "Maple", bg: "linear-gradient(160deg,#fbe9d8,#f2c39a 45%,#e39a63)", card: "rgba(255,248,240,0.66)", button: "#a74022" },
  { id: "rainycafe", name: "Rainy Café", bg: "linear-gradient(160deg,#1c1714,#2c241f 45%,#3a2f28)", card: "rgba(52,42,36,0.6)", button: "#e2b582", dark: true },
  { id: "cozysweater", name: "Cozy Sweater", bg: "linear-gradient(160deg,#f7ece4,#e8cfc0 45%,#d4ae98)", card: "rgba(255,249,245,0.66)", button: "#934935" },
  { id: "sweetheart", name: "Sweetheart", bg: "linear-gradient(160deg,#fff0f3,#ffc4d0 45%,#ff98ab)", card: "rgba(255,247,249,0.68)", button: "#b22d4d" },
  { id: "rosewater", name: "Rosé", bg: "linear-gradient(160deg,#fbf1ed,#efd3cb 45%,#e4bea6)", card: "rgba(255,250,248,0.66)", button: "#944052" },
  { id: "loveletter", name: "Love Letter", bg: "linear-gradient(160deg,#fbf5ec,#f1e3cf 45%,#e3cdb0)", card: "rgba(255,252,246,0.7)", button: "#aa373b" },
];

export const themeById = (id) => THEMES.find((t) => t.id === id);

export const packOfTheme = (id) => PACKS.find((p) => p.themes.includes(id));

// the label pickers show: core premium packs carry ✦ (seasonal packs are
// already set apart by their season name)
export const packLabel = (pack) =>
  pack.premium && pack.kind === "core" ? `${pack.name} ✦` : pack.name;

// premium fonts render under a divider like the themes
export const PREMIUM_FONTS = ["regal", "luxe", "storybook"];

// families/weights live in App.css under [data-font="…"]; previews scope
// them by setting data-font on the preview element. `families` are google
// fonts css2 specs; only the active pair loads up front.
export const FONTS = [
  { id: "friendly", name: "Friendly", desc: "Fredoka + Nunito", families: ["Fredoka:wght@600", "Nunito:wght@400;500;600;700"] },
  { id: "bold", name: "Bold", desc: "Bricolage Grotesque + Inter", families: ["Bricolage+Grotesque:opsz,wght@12..96,800", "Inter:wght@400;500;600;700"] },
  { id: "calm", name: "Calm", desc: "Comfortaa + Lexend", families: ["Comfortaa:wght@700", "Lexend:wght@400;500;600;700"] },
  { id: "elegant", name: "Elegant", desc: "Fraunces + Figtree", families: ["Fraunces:opsz,wght@9..144,600", "Figtree:wght@400;500;600;700"] },
  { id: "script", name: "Script", desc: "Dancing Script + Figtree", families: ["Dancing+Script:wght@700", "Figtree:wght@400;500;600;700"] },
  { id: "notebook", name: "Notebook", desc: "Caveat + Nunito Sans", families: ["Caveat:wght@700", "Nunito+Sans:wght@400;500;600;700"] },
  { id: "regal", name: "Regal", desc: "Cinzel + Manrope", families: ["Cinzel:wght@700", "Manrope:wght@400;500;600;700"] },
  { id: "luxe", name: "Luxe", desc: "Marcellus + Figtree", families: ["Marcellus", "Figtree:wght@400;500;600;700"] },
  { id: "storybook", name: "Storybook", desc: "Cormorant Garamond + Lato", families: ["Cormorant+Garamond:wght@700", "Lato:wght@400;700"] },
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

// retired font ids -> the closest current pair. applied on every apply, so
// both saved and synced picks land on a real font
const FONT_ALIASES = {
  fun: "friendly",
  playful: "friendly",
  rounded: "friendly",
  modern: "bold",
  clean: "bold",
  novel: "storybook",
  editorial: "storybook",
  deco: "regal",
};

export function applyFont(id) {
  const wanted = FONT_ALIASES[id] ?? id;
  const font = FONTS.find((f) => f.id === wanted) ?? FONTS.find((f) => f.id === "elegant");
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
  root.toggleAttribute("data-daysky", !!entry.daysky);
  // the Classic pack: App.css gives these a richer layered background and
  // sheened cards
  root.toggleAttribute("data-classic", packOfTheme(entry.id)?.id === "classic");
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
  purple: "lavender",
  wisteria: "lavender",
  rose: "blossom",
  pink: "blossom",
  sakura: "blossom",
  meadow: "matcha",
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
  koi: "seaspray",
  lagoon: "seaspray",
  seasalt: "seaspray",
  starry: "constellations",
  eclipse: "meteor",
  city: "meteor",
  nacre: "opal",
  prism: "opal",
  harvest: "maple",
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
  const root = document.documentElement;
  root.dataset.calm = on ? "true" : "false";
  // calm's Reduce motion option (on unless switched off); Settings motion
  // follows this rather than the on/off switch alone
  root.toggleAttribute(
    "data-calm-still",
    !!on && (typeof calm === "boolean" || calm?.options?.reduceMotion !== false),
  );
  try {
    localStorage.setItem(CALM_KEY, JSON.stringify(calm));
  } catch {
    /* private mode etc. */
  }
}

export function currentCalm() {
  try {
    const saved = JSON.parse(localStorage.getItem(CALM_KEY));
    // options load even while calm is off: they're editable in Settings
    // and take effect when it's turned on
    return {
      on: saved === true || !!saved?.on,
      options: saved?.options || {},
    };
  } catch {
    return { on: false, options: {} };
  }
}
