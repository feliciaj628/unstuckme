# Editing themes

Everything visual lives in two places:

- **`src/App.css`** - the actual colors. Each theme is a `[data-theme="…"]` block of CSS variables setting base tokens (`--bg`, `--card-tint`, `--btn-base`, text colors, surfaces). Gradient stops (`--bg-1/3`), `--card-bg`, and `--btn-top` are derived automatically in the shared `[data-theme]` block, and `faded`/`vivid` variants are computed with `color-mix` - no per-theme variant blocks needed.
- **`src/lib/themes.js`** - `PACKS` (the catalog: every theme in exactly one pack, see "Packs" below), `THEMES` (names/swatches, plus `dark`/`starry`/`daysky` flags), `VARIANTS`, `FONTS`. Update this when adding/removing themes or fonts; the CSS is what actually paints. Old theme IDs get renamed in `currentSettings()` so saved choices carry over.

`applyTheme` sets `data-theme`/`data-variant` on `<html>`, plus `data-dark` for themes flagged `dark: true` and `data-starry` for `starry: true`. It also sets `color-scheme` (dark on dark themes, so native scrollbars and `<select>` popups match) and the `<meta name="theme-color">` from the swatch. CSS targets dark or starry themes with `[data-dark]` / `[data-starry]`, never with lists of theme ids.

## The variables

Each theme block sets the same tokens. What they drive:

| Token | Used for |
|---|---|
| `--bg-1/2/3` | page background gradient (three stops) |
| `--card-bg`, `--card-border` | big surfaces - `.card`, `.card-solid` derives its opaque color from `--card-bg` |
| `--pill-bg`, `--pill-hover`, `--pill-soft` | task rows, option tiles, menu items (`pill-soft` = 45% of `pill-bg`) |
| `--panel-bg` | popovers/dropdowns (`.panel`) |
| `--chip-bg` | small tags (`.chip`) |
| `--field-border` | input borders |
| `--overlay-bg` | dimmed backdrop (`.overlay`) |
| `--text-main` / `--text-soft` / `--text-faint` | body / secondary / hint text (`text-main`, `text-soft`, `text-faint` classes) |
| `--nav-active` / `--nav-text` | navbar links, active vs idle |
| `--title-text` / `--title-base` / `--title-shadow` | page titles: gradient runs from `--title-text` into a tint of `--btn-base`. Light-title themes get a deep-accent outline (`--title-edge-deep`); pale themes (`blossom`, `frost`, `meadow`, and the newer light themes) use a dark ink `--title-base` and set `--title-shadow` to a white edge |
| `--btn-top` / `--btn-bottom` | button gradient ends (`.button`) |
| `--btn-text` | button label color, derived automatically: dark accent-tinted ink when `--btn-bottom` is lighter than oklch L 0.6, white otherwise. Never hard-code `text-white` on `.button`: Tailwind utilities beat component styles |
| `--shadow-tint` | card/button shadow color, derived from `--bg` so shadows carry the theme's hue |
| `--danger` / `--success` / `--warn` (+ `-bg`, `--warn-border`) | status colors, set once in the shared `[data-theme]` block with lighter values under `[data-dark]`; text clears 4.5:1 on cards. Use the classes `text-danger`, `text-success`, `text-warn`, `notice-warn`, `notice-danger`, `hover-danger`, and `border-soft` (= `--field-border`) instead of Tailwind palette colors like `text-red-600` or `border-gray-300`, which break on dark themes |

Shared bits that are the same in every theme (`--font-*`, shadows, radii) live in `.card`/`.pill`/etc. in the `@layer components` block below the themes - change those once and they apply everywhere.

## Contrast targets

Every theme × variant was checked against these minimums (WCAG ratios, measured on the real composited colors):

- button label on the button gradient: 4.5
- `--text-main` on a card: 4.5
- `--text-faint` on a card: 3
- `--nav-text` on the page background: 4.5
- `--nav-active` on the active pill: 3

When you recolor a theme, first move `--btn-base`, `--nav-*` or `--text-faint` in lightness only (e.g. `oklch(from #hex calc(l - 0.05) c h)`), so the hue stays and the number passes. Sky-colored light themes (sakura) keep white titles by design; the outline carries their legibility.

Retired or renamed theme IDs are mapped in `THEME_ALIASES` in `themes.js` (exact matches only), e.g. `porcelain`/`marble`/`pearl`/`blanket`/`coffee`/`mocha` → `frost`, `clementine`/`lemonade`/`apricot`/`terracotta`/`peach` → `blossom`, `wisteria` (Grape Soda) and `purple` → `lavender`, `rose` (Rosé) → `blossom`, `sunset`/`twilight` → `dusk`, `starry` (Starry Night) → `constellations`, `eclipse`/`city` → `meteor`, `lagoon` (the old Sea Glass)/`seasalt` (Sea Salt)/`koi` → `seaspray` (today's Sea Glass, the midpoint of the two). A new theme can't reuse an alias key; that's why the pink sunset theme is `pinksunset` and today's Sea Glass is `seaspray`. Display names can change freely without an alias.


## Classic polish

`applyTheme` also sets `data-classic` on `<html>` for themes in the Classic pack (`packOfTheme(id).id === "classic"`). The "classic pack polish" block in `App.css` (after `#root::before`) gives these themes depth without a motif:

- **Layered background**: `#root::before` gets three soft blobs over the usual gradient: a light sheen top left, the accent glow bottom right and a pale haze on the left. The gradient's three stops (`--classic-top`, `--classic-mid`, `--classic-bottom`) take the theme's colours with chroma lifted 35% (relative oklch, lightness and hue unchanged), so the classic sky reads more vivid; the ends are pulled 45% of the way toward `--bg-2`. Blobs stay faint (sheen 0.18, accent glow 18%, haze 35%).
- **Cards**: `.card` gets a soft top sheen (`--classic-card-sheen`) and is a little more see-through: its fill keeps 80% of the theme's card alpha. The joined Hub layout still drops card shadows.

All themes share the raised-card depth vars at the top of `App.css`: `--card-bevel` (lit top edge, shaded bottom edge), `--card-lift` and the stronger `--hub-lift` (layered shadows in `--shadow-tint`). Dark themes swap the tint for `--dark-shade`, the page color `--bg` at 45% of its lightness, using a contact shadow plus a modest outer layer. Black read as a dark smear under the widgets on the lighter dark themes (`dusk`, `nebula`, `moonlit`). Dark cards also shine along the top: the bevel adds a bright top line with a soft glow beneath it, and the border's top side is brighter than its sides, so the light fades down around the corners. `oilslick` and `neonrim` keep their own rims. These combine into `--card-elevation` and `--hub-elevation`. The joined Hub block casts `--hub-lift` from `.hub-joined::before`. With the stats bar on top, the bar and the block each cast their own part, clipped at the seam with `clip-path` and squared off there. Otherwise the block's shadow spreads up under the see-through bar and greys it.

Strengths are `--classic-*` variables on `[data-classic]`, with lighter values under `[data-classic][data-dark]`.

### Remade classics (trial): Sky Blue, Matcha, Lavender, Periwinkle

`ocean`, `matcha`, `lavender` and `periwinkle` were rebuilt as a trial for a classic overhaul: an airy light sky (`--bg-1`/`--bg-3` set explicitly) and warm paper cards that are a smidge see-through (`--card-alpha` ~0.67, kept in every variant), with white card and Hub borders and see-through blurred menus (`.panel`). Their titles use the shared style (dark theme-tinted ink with a white sticker edge, as on Frost). Two optional tokens make the Hub less plain and work for any theme that sets them: `--hub-wash` (a gradient across the top of each Hub card in the theme's hue; clear by default) and `--widget-title` (Hub widget title colour; falls back to `--text-soft`). The stats bar (`.hub-stats`) skips the wash: it's short enough that the wash would cover all of it and grey it against the widgets. Sky Blue's block uses `:root[data-theme="ocean"]` because it sits above the shared `[data-theme]` derivations in the file.

## Packs

`PACKS` in `themes.js` is the theme catalog, in display order. Every theme belongs to exactly one pack, and a pack is the unit that will be sold, so pack ids are stable (`classic`, `nightsky`, `daysky`, `iridescent`, `depths`, `more`, `spring`, `summer`, `autumn`, `halloween`, `winter`, `valentines`). Each pack has:

- `name`: shown in the pickers; `packLabel(pack)` adds ✦ to premium core packs.
- `kind`: `"core"` packs list first, then `"seasonal"` packs in calendar order.
- `premium`: whether the pack is paid.
- `free` (optional): themes inside a premium pack that stay free (Candy Corn in Halloween; Snowfall, Gingerbread, Candy Cane and Evergreen in Winter).
- `themes`: theme ids, in display order. Ids avoid `THEME_ALIASES` keys ("lemonade", "rose" are taken), so some differ from their display names.

`packOfTheme(id)` finds a theme's pack and `themeById(id)` its entry. Nothing is locked yet. When paid packs and point unlocks land, ownership should be answered in one place next to these helpers: owns the pack, or unlocked that theme, or the theme is free. The pickers then ask it rather than keeping their own lists. `more` holds premium themes still waiting for a themed pack (Sunbeam, Honeycomb); Golden Hour was retired, Pink Sunset moved to Day Sky and Emberlight (`lumen`) to Autumn.

Settings → Theme is **My Themes**: a compact card per pack you have (free packs like Classic, then the ones you added), each with its name, theme count, the current theme if it's in that pack, and a few `PackSwatches`. Tapping a card swaps the cards for that pack's tiles, with a "‹ My Themes" pill to go back. The last card, "Browse all themes", leads to the Themes page. The Themes page (`src/pages/Themes.jsx`, `/themes`) is **Browse all themes**: every pack is a row with its swatches and a + (`AddPackButton`) that adds it to My Themes. The + turns into a ✓, and tapping ✓ removes the pack. Free packs say "Included" instead. Tapping a row opens it to show its tiles to try (the pack of the current theme starts open). The page's "‹ Back" pill returns to where you came from (Settings on a direct visit).

Added packs live in `src/utils/myThemes.js` under the localStorage key `myThemePacks` (pack ids, in the order they were added), so they sync with the account. Free packs (`premium: false`) are always included and never stored. Retired ids drop out on load. Adding is the stand-in for unlocking until paid packs exist (see `packOfTheme` above).

## Seasonal themes

Seasonal packs (`kind: "seasonal"` in `PACKS`) list after the core packs, in calendar order: Spring, Summer, Autumn, Halloween, Winter, Valentine's. Spring, Summer, Autumn and Valentine's are all premium; Halloween and Winter are premium with a few free themes (see `free`).

Spring, Summer, Autumn and Valentine's keep their tokens and decorations in their own stylesheets, `src/styles/seasons/<pack>.css`, and Day Sky in `src/styles/packs/daysky.css`, all imported in `App.jsx` right after `App.css`. Loading after it is what lets their plain `[data-theme="…"]` blocks override the shared `[data-theme]` defaults. It also means they'd beat `App.css`'s `[data-variant="faded"/"vivid"]` rules at equal specificity, so in these sheets the variant-driven tokens (`--bg-1`, `--bg-2`, `--bg-3`, `--card-bg`) go in `[data-theme="…"]:not([data-variant="faded"], [data-variant="vivid"])`, and everything else in the plain block. Emberlight's and Pink Sunset's tokens stay in `App.css`. Halloween and Winter predate this and still live in `App.css`.

### Halloween

Tokens sit with the other theme blocks in `App.css`; decorations are in the "halloween decorations" block above `::selection`. `boneyard`, `witchy` and `haunted` are flagged `dark: true`; `witchy` is also `starry: true`. The light one (`candycorn`) uses dark ink titles with a white edge. Each decoration's strength is a variable that faded/vivid change.

| Theme | Look | Decoration | Motion |
|---|---|---|---|
| `boneyard` (premium) | charcoal, bone-white accent | skull + crossed-bone scatter (`--bone-opacity`) + a skeleton hanging top right (`::after`) | skeleton sways |
| `witchy` (premium) | deep violet, potion green | full moon with a witch on a broom + bubbling cauldron (`--witch-opacity`), shared stars | stars twinkle |
| `haunted` (premium) | blue slate, ecto cyan | bottom mist (`::after`) + two layers of rising ghosts (`body::before`, `--ghost-opacity`, tiles 600/400px high so `deco-rise` loops seamlessly) | ghosts rise |
| `candycorn` | cream → yellow → orange stripes | candy corn scatter (`--candy-opacity`) | none |

## Fonts

Each `[data-font="…"]` block in `App.css` sets `--font-title`, `--font-body`, `--title-weight`, `--title-tracking` and `--title-style`. `.title-font` applies the title set; `body` uses `--font-body`. The Settings previews put `data-font` on each card, so they render from the same CSS. Font IDs are stored in localStorage, so rename one only if you also migrate it in `currentSettings()`. Google Fonts specs live in each `FONTS` entry's `families`: `applyFont` injects a stylesheet for the active pair only, and `loadAllFontPreviews()` loads every pair when Settings → Fonts opens.

Script fonts belong in titles only; pair them with a plain sans body (the `script` option uses Dancing Script + Figtree). Keep `--title-tracking: 0` for connected scripts, because letter-spacing breaks the joins between letters.

Text that sits directly on the page rather than inside a card (e.g. "← Back" links) should use `.page-link`. It uses `--text-soft` by default; themes whose cards are light but whose page is dark (`pinksunset`) set `--page-link` to their light nav colour so these links stay readable.

Page titles (`PageTitle`) have three parts: `.page-title` (fade/rise entrance), `.page-title-text` (gradient fill + drop-shadow edge), and `.title-accent` (a small glowing bar). Pass emoji through the `emoji` prop, not inside the title text, because gradient-clipped text turns emoji into flat silhouettes. Calm mode and `prefers-reduced-motion` turn off the entrance animation. Titles display in lowercase to match the "unstuckme" wordmark. This is done with `text-transform` on `.page-title`, so write titles in normal case in the JSX.

## Making a change uniform across all themes

Two ways, pick per change:

1. **Token-level (every theme same value).** If the token is identical across themes already (e.g. all light themes use `rgb(255 255 255 / 0.7)` for `--pill-bg`), edit each `[data-theme]` block the same way. Tip: `Ctrl+F` the old value - if it appears verbatim in every block, find-and-replace is safe and uniform. `night` is the exception - it uses dark values on purpose.

2. **Semantic change.** If you mean "always 10% lighter" rather than "always this hex", adjust each theme's value proportionally instead of copying one hex. Copying a hex across themes bakes one theme's hue into all of them.

`:root` doubles as the `frost` theme (`:root, [data-theme="frost"]`), so frost's tokens, including `--nav-active`/`--nav-text`, live in that first block.

## Variants

`faded`/`vivid` are computed once for every theme from `--bg`, `--btn-base` and `--card-tint`:

- **faded** mixes toward white. Titles switch to the theme's own ink (`--text-main` nudged toward `--btn-base`).
- **vivid** raises the theme's own chroma with relative oklch colors, so warm themes stay warm; the old mix toward a fixed blue turned them purple. Browsers without relative-color support render vivid backgrounds like balanced.

Dark themes (`[data-dark]`) override both with their own gloom mixes. To change intensity behavior, edit those shared blocks - no per-theme variant blocks exist apart from frost's.

## Aurora

`aurora` is a dark theme plus animated light ribbons drawn by `[data-theme="aurora"]::before` (blurred green/teal/violet/pink bands, `z-index: -1`, fixed behind the page). `--aurora-opacity` sets their strength per variant (faded 0.55, balanced 0.85, vivid 1).

Stars sit one layer further back (`z-index: -2`).

## Starry sky

Themes flagged `starry: true` (`dusk`, `aurora`, `constellations`, `milkyway`, `starlake`, `meteor`, `nebula`, `moonlit`, `winter`, `witchy`) share one star field, defined once under `[data-starry]`: `html::after` is a dense dim field, and `body::before`/`body::after` are sparse bright stars twinkling out of phase (`star-twinkle`). Each layer tiles an SVG of randomly scattered stars (fixed seed) at large sizes with no common grid, offset from each other. Don't go back to one `radial-gradient` dot per small tile: each dot repeats on its own grid, and where the grids don't overlap they show as straight rows and columns of stars; a mask fades the stars out toward the bottom of the screen. To give another theme stars, set `starry: true` on its `THEMES` entry.

`--star-opacity` (default 1) scales the dim field; aurora ties it to `--aurora-opacity` so Faded dims the stars along with the ribbons.

Calm mode and `prefers-reduced-motion` stop the drift and twinkle; theme colors stay identical in calm mode.

## Day sky

The daytime counterpart to the star field: themes flagged `daysky: true` (the Day Sky collection) get `data-daysky` on `<html>` from `applyTheme`, and share one sky layer defined under `[data-daysky]` in `src/styles/packs/daysky.css`: soft drifting clouds plus a sun or horizon glow, tuned per theme through variables set in each theme block. To give another theme the sky, set `daysky: true` on its `THEMES` entry. Calm mode and `prefers-reduced-motion` stop the drift.

## Night sky scenes

`constellations`, `milkyway` and `starlake` keep the shared star field and draw on the two fixed layers it leaves free, `html::before` and `#root::after` (both z -1, above the stars). Calm mode and reduced motion stop their motion.

| Theme | Decoration | Motion |
|---|---|---|
| `constellations` | the Big Dipper, Cassiopeia, Orion and Cygnus drawn as a star chart with thin gold lines, kept to the corners (one SVG, `::before`) | lines glow slowly (`chart-glow`) |
| `milkyway` | shaped like the real Milky Way: a band arcing across the sky that tapers toward its far end, a wide warm-gold core bulge a third of the way along, patchy star clouds, and the Great Rift's dark dust lanes splitting it through the core. One SVG of tapered ribbons (halo, band, core) along a single cubic curve, warm at the core and cooler at the ends, noise-displaced and blurred (`::before`); tiny stars masked to the same ribbon (`#root::after`) | band stars shimmer |
| `starlake` | flat waterline two-thirds down with a far shore sitting on it (one 900×110 SVG tile: a hazy lighter ridge with tiny distant pines behind a dark near treeline of tiered pines, a few rounded leafy trees and occasional gaps), the shore mirrored faintly in the water, dark banks curving in from the bottom corners - all on `::before`, covering the star field below the shore (positions use `vh`, since background-position `%` would place the tiles proportionally, not as offsets); star reflections in the water (`#root::after`) | reflections ripple (`lake-ripple`) |

## Meteor shower

`meteor` is a starry theme plus two meteor layers: `html::before` and `#root::after`, the only fixed layers the star field leaves free. Each layer is one streak (a gradient bar with a bright head and a soft glow) that burns for ~0.6s three times per cycle at different spots, travelling down-right at 28°. The layers run 17s and 23s cycles (the second starts 4s late), so the streaks don't fall in a visible rhythm. `--meteor-opacity` dims them on Faded. Calm mode and reduced motion hide the meteors; the star field stays.

## Theme decorations (every other theme)

Every non-starry theme gets its own background decoration in the same fixed slots (`html::before`, `html::after`, `body::before`, `body::after`, behind all content). The page gradient itself is painted by `#root::before` at `z-index: -3`, below every decoration:

| Theme | Decoration | Motion |
|---|---|---|
| `ocean` | soft sunbeams from the top + two layers of rising bubbles | beams pulse, bubbles rise |
| `sakura` | cherry-blossom petals (notched SVG shape), near + far layers | fall diagonally at two speeds |
| `matcha` | soft bokeh circles | drift upward like steam |
| `forest` | layered pine silhouettes along the bottom + fireflies | fireflies glow and drift |
| `pinksunset` | sun sinking at the bottom edge with a gold halo (`::before`, strength via `--sun-opacity`) | sun breathes; calm and reduced motion stop it |
| `blossom` | five-petal cherry blossoms (inline SVG) down the right edge and in the bottom-left corner (`::before`, strength via `--bloom-opacity`) | none |
| `sunbeam` (premium) | diagonal light shaft (`::before`) with dust motes masked to it: tiny sharp far motes (`::after`) and big soft near ones (`body::before`) | shaft breathes, motes rise (tiles scroll via `depth-motes` so the mask stays fixed), near motes glint |
| `opal` (premium) | blurred pastel colour fields (`::after`), soft-light iridescent sheen (`::before`), fine grain (`body::before`) | fields shift, sheen turns |
| `bubblebath` (premium) | tiny faint bubbles (`::after`), big rainbow-rimmed bubbles with highlights (`::before`), foam along the bottom (`body::before`) | both bubble layers rise at different speeds |
| `honeycomb` (premium) | blurred amber glow (`::after`), hexagon comb grid fading out toward the centre (`::before`), glints on the wax (`body::before`) | glints shimmer |
| `silk` (premium) | warm blurred glow (`::after`), soft blurred fabric folds with sheen on each crest (`::before`), a satin highlight (`body::before`) | folds ripple (`silk-ripple`), highlight slides (`silk-sweep`) |
| `oilslick` (Oil Slick, premium, dark) | wide marbled oil-film swirls weighted to deep blue / indigo / violet with a thin gold glint (`::after`, an SVG noise field banded into oil colours), a dark pool behind the content (`body::before`), blue-violet oil rims on cards + sheen on buttons + title bar | swirls drift (`oil-drift`), rims rotate (`oil-turn`) |
| `neonrim` (Neon Edge, premium, dark) | plain dark page with a soft glow; full-spectrum rims on cards (opaque fill over a conic border), sheen + glow on buttons, rainbow title bar. Shares the rim rules with Oil Slick; `--oil-stops` sets each theme's colours | rims rotate (`oil-turn`, via the `--oil-angle` `@property`) |

The five light depth themes share `--depth-opacity` (faded 0.55, balanced 0.85, vivid 1) and one calm/reduced-motion block that stops all their motion.

Rules for moving layers - breaking them makes the loop visibly jump:

- Moving layers extend past the viewport (e.g. `bottom: -1200px`) and animate one shared keyframe by a fixed distance: `deco-rise` (−1200px Y) or `deco-fall` (600px X, 1200px Y), both in `App.css`. There's no shared horizontal one; a sideways drift defines its own pack-prefixed keyframe over 1200px X (e.g. `summer-drift-x`).
- Every tile in the layer must divide that distance on the moving axis (rise: heights divide 1200; fall: widths divide 600 and heights divide 1200; a 1200px drift: widths divide 1200). Non-moving axes are free - use odd, coprime sizes so dots don't line up in columns.
- Shapes that aren't circles (petals, pines) are inline SVG `data:` URIs. Leave a transparent row at the edge of `repeat-x` SVG tiles, or the tile edge draws a seam line.

Calm mode stops the motion and drops these layers to 0.6 opacity; `prefers-reduced-motion` stops the motion.

## Adding a theme

1. Copy a `[data-theme]` block, rename the selector, recolor tokens (`--bg`, `--card-tint`, `--btn-base`, `--nav-active`, `--nav-text`, `--title-text`, the three text colors, `--field-border`, `--chip-bg`, `--overlay-bg`).
2. If retiring an old theme ID, add it to `THEME_ALIASES` in `themes.js`.
3. Add an entry to `THEMES` in `themes.js` - `bg`/`card`/`button` are the Settings-picker swatch, and must be the colors the theme actually renders in Balanced, not its raw CSS tokens: `bg` is the page gradient's three resolved stops (`--bg-1`/`--bg-2`/`--bg-3`, or the boosted `--classic-*` stops for Classic themes) as `linear-gradient(160deg, a, b 45%, c)`; `card` is the resolved `--card-bg` (Classic cards keep 80% of its alpha); `button` is the midpoint of `--btn-top`/`--btn-bottom`. Read them in DevTools by resolving each var on a probe element. Candy Cane and Aurora keep hand-drawn swatches that show their decorations. Add `dark: true` for a dark theme (dark variant mixes, light status colors) and `starry: true` for the shared star field. Then add its id to exactly one pack's `themes` in `PACKS`; that decides where it lists and whether it's premium.
4. Sanity-check: set it in Settings, flip variants, check contrast on buttons + nav.

## Quick verification loop

```
npm run dev → Settings → pick theme + variant → click around Hub/tasks
```

DevTools → Elements → `<html>` shows `data-theme`/`data-variant`/`data-dark`/`data-starry`/`data-calm`/`data-font` attributes; the computed pane shows which `--token` won. Calm mode and the OS "reduce motion" setting only kill motion (`animation: none`, zeroed transitions, no hover lifts); they don't change colors, shadows, or surfaces. Settings' own transitions (expand, sub-page fade, height easing; `.settings-motion`, `.settings-in`) are the exception: under Calm they follow its Reduce motion option (`data-calm-still`, set by `applyCalm`), not the on/off switch.
