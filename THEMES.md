# Editing themes

Everything visual lives in two places:

- **`src/App.css`** - the actual colors. Each theme is a `[data-theme="…"]` block of CSS variables setting base tokens (`--bg`, `--card-tint`, `--btn-base`, text colors, surfaces). Gradient stops (`--bg-1/3`), `--card-bg`, and `--btn-top` are derived automatically in the shared `[data-theme]` block, and `faded`/`vivid` variants are computed with `color-mix` - no per-theme variant blocks needed.
- **`src/lib/themes.js`** - `THEMES` (names/emojis/swatches for the Settings picker), `VARIANTS`, `FONTS`. Update this when adding/removing themes or fonts; the CSS is what actually paints. Old theme IDs get renamed in `currentSettings()` so saved choices carry over.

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
| `--title-text` / `--title-base` / `--title-shadow` | page titles: gradient runs from `--title-text` into a tint of `--btn-base`. Light-title themes get a deep-accent outline (`--title-edge-deep`); pale themes (`blossom`, `periwinkle`, `frost`, `meadow`, `shortcake`, and the newer light themes) use a dark ink `--title-base` and set `--title-shadow` to a white edge |
| `--btn-top` / `--btn-bottom` | button gradient ends (`.button`) |
| `--btn-text` | button label color, derived automatically: dark accent-tinted ink when `--btn-bottom` is lighter than oklch L 0.6, white otherwise. Never hard-code `text-white` on `.button`: Tailwind utilities beat component styles |
| `--shadow-tint` | card/button shadow color, derived from `--bg` so shadows carry the theme's hue |

Shared bits that are the same in every theme (`--font-*`, shadows, radii) live in `.card`/`.pill`/etc. in the `@layer components` block below the themes - change those once and they apply everywhere.

## Contrast targets

Every theme × variant was checked against these minimums (WCAG ratios, measured on the real composited colors):

- button label on the button gradient: 4.5
- `--text-main` on a card: 4.5
- `--text-faint` on a card: 3
- `--nav-text` on the page background: 4.5
- `--nav-active` on the active pill: 3

When you recolor a theme, first move `--btn-base`, `--nav-*` or `--text-faint` in lightness only (e.g. `oklch(from #hex calc(l - 0.05) c h)`), so the hue stays and the number passes. Sky-colored light themes (ocean, sakura, matcha, lavender) keep white titles by design; the outline carries their legibility.

Retired or renamed theme IDs are mapped in `THEME_ALIASES` in `themes.js` (exact matches only), e.g. `porcelain`/`marble`/`pearl`/`blanket`/`coffee`/`mocha` → `frost`, `clementine`/`lemonade`/`apricot`/`terracotta`/`peach` → `blossom`, `sunset` → `twilight`. A new theme can't reuse an alias key; that's why the pink sunset theme is `pinksunset`. Display names can change freely without an alias: the Sea Glass theme keeps the id `lagoon`.


## Seasonal themes

`SEASONS` in `themes.js` lists seasonal collections. Each renders as its own labelled section in the Settings picker, after Premium, and its themes are left out of the free/premium lists. The themes stay in `THEMES`, so saved picks keep working, and they keep any `PREMIUM_THEMES` flag. To add one, append an entry such as `{ id: "autumn", name: "Autumn", themes: [...] }`. Currently: Halloween → `boneyard`, `pumpkinpatch`, `witchy`, `cobweb`, `haunted`, `candycorn`; Winter → `winter` (Winter Night).

### Halloween

Tokens sit after `paper` in `App.css`; decorations are in the "halloween decorations" block above `::selection`. `boneyard`, `witchy` and `haunted` are dark and are in the dark-variant lists; `witchy` is also in the starry `:is(...)` lists. The three light ones use dark ink titles with a white edge. Each decoration's strength is a variable that faded/vivid change.

| Theme | Look | Decoration | Motion |
|---|---|---|---|
| `boneyard` (premium) | charcoal, bone-white accent | skull + crossed-bone scatter (`--bone-opacity`) + a skeleton hanging top right (`::after`) | skeleton sways |
| `pumpkinpatch` | beige, burnt orange | small pumpkins scattered on a 340×300 tile (`--pumpkin-opacity`); keeps its beige in every variant | none |
| `witchy` (premium) | deep violet, potion green | full moon with a witch on a broom + bubbling cauldron (`--witch-opacity`), shared stars | stars twinkle |
| `cobweb` (premium) | mist gray, crimson | cobwebs in both top corners (`--web-opacity`) + three spiders on threads (`::after`) | spiders bob |
| `haunted` (premium) | blue slate, ecto cyan | bottom mist (`::after`) + two layers of rising ghosts (`body::before`, `--ghost-opacity`, tiles 600/400px high so `deco-rise` loops seamlessly) | ghosts rise |
| `candycorn` | cream → yellow → orange stripes | candy corn scatter (`--candy-opacity`) | none |

## Fonts

Each `[data-font="…"]` block in `App.css` sets `--font-title`, `--font-body`, `--title-weight`, `--title-tracking` and `--title-style`. `.title-font` applies the title set; `body` uses `--font-body`. The Settings previews put `data-font` on each card, so they render from the same CSS. Font IDs are stored in localStorage, so rename one only if you also migrate it in `currentSettings()`. When you add a family or weight, update the Google Fonts `<link>` in `index.html` as well.

Script fonts belong in titles only; pair them with a plain sans body (the `script` option uses Dancing Script + Figtree). Keep `--title-tracking: 0` for connected scripts, because letter-spacing breaks the joins between letters.

Text that sits directly on the page rather than inside a card (e.g. "← Back" links) should use `.page-link`. It uses `--text-soft` by default; themes whose cards are light but whose page is dark (`pinksunset`) set `--page-link` to their light nav colour so these links stay readable.

Page titles (`PageTitle`) have three parts: `.page-title` (fade/rise entrance), `.page-title-text` (gradient fill + drop-shadow edge), and `.title-accent` (a small glowing bar). Pass emoji through the `emoji` prop, not inside the title text, because gradient-clipped text turns emoji into flat silhouettes. Calm mode and `prefers-reduced-motion` turn off the entrance animation; calm mode also softens the shadow. Titles display in lowercase to match the "unstuckme" wordmark. This is done with `text-transform` on `.page-title`, so write titles in normal case in the JSX.

## Making a change uniform across all themes

Two ways, pick per change:

1. **Token-level (every theme same value).** If the token is identical across themes already (e.g. all light themes use `rgb(255 255 255 / 0.7)` for `--pill-bg`), edit each `[data-theme]` block the same way. Tip: `Ctrl+F` the old value - if it appears verbatim in every block, find-and-replace is safe and uniform. `night` is the exception - it uses dark values on purpose.

2. **Semantic change.** If you mean "always 10% lighter" rather than "always this hex", adjust each theme's value proportionally instead of copying one hex. Copying a hex across themes bakes one theme's hue into all of them.

`:root` doubles as the `frost` theme (`:root, [data-theme="frost"]`), so frost's tokens, including `--nav-active`/`--nav-text`, live in that first block.

## Variants

`faded`/`vivid` are computed once for every theme from `--bg`, `--btn-base` and `--card-tint`:

- **faded** mixes toward white. Titles switch to the theme's own ink (`--text-main` nudged toward `--btn-base`).
- **vivid** raises the theme's own chroma with relative oklch colors, so warm themes stay warm; the old mix toward a fixed blue turned them purple. Browsers without relative-color support render vivid backgrounds like balanced.

Dark themes override both with their own gloom mixes. To change intensity behavior, edit those shared blocks - no per-theme variant blocks exist apart from frost's.

## Aurora

`aurora` is a dark theme plus animated light ribbons drawn by `[data-theme="aurora"]::before` (blurred green/teal/violet/pink bands, `z-index: -1`, fixed behind the page). `--aurora-opacity` sets their strength per variant (faded 0.55, balanced 0.85, vivid 1).

Stars sit one layer further back (`z-index: -2`).

## Starry sky (night, dusk, aurora)

`night`, `dusk` and `aurora` share one star field, defined once with `:is([data-theme="night"], [data-theme="dusk"], [data-theme="aurora"])`: `html::after` is a dense dim field, and `body::before`/`body::after` are sparse bright stars twinkling out of phase (`star-twinkle`). Each layer tiles tiny `radial-gradient` dots at odd, coprime tile sizes so the pattern doesn't visibly repeat; a mask fades the stars out toward the bottom of the screen. To give another theme stars, add its selector to those `:is(...)` lists.

`--star-opacity` (default 1) scales the dim field; aurora ties it to `--aurora-opacity` so Faded dims the stars along with the ribbons.

Calm mode and `prefers-reduced-motion` stop the drift and twinkle; calm also dims aurora's ribbons and holds the bright stars at 0.7 opacity.

## Theme decorations (every other theme)

Every non-starry theme gets its own background decoration in the same three fixed slots (`html::after`, `body::before`, `body::after`, `z-index: -2`, behind all content):

| Theme | Decoration | Motion |
|---|---|---|
| `ocean` | soft sunbeams from the top + two layers of rising bubbles | beams pulse, bubbles rise |
| `wisteria` | blossom clusters hanging along the top edge + small falling petals | clusters sway, petals fall |
| `sakura` | cherry-blossom petals (notched SVG shape), near + far layers | fall diagonally at two speeds |
| `matcha` | soft bokeh circles | drift upward like steam |
| `cloud` | sky wash + two layers of clouds | clouds drift sideways |
| `oatmilk` | oat flecks + paper grain | none (it's the calm theme) |
| `forest` | layered pine silhouettes along the bottom + fireflies | fireflies glow and drift |
| `shortcake` | frosting band behind the navbar with wide scallops dripping off its bottom edge (drawn on `nav` / `nav::after`, so it matches the nav's height and scrolls with it) + golden strawberry seeds in the lower half (`::after`, strength via `--seed-opacity`) | none |
| `pinksunset` | sun sinking at the bottom edge with a gold halo (`::before`, strength via `--sun-opacity`) | sun breathes; calm and reduced motion stop it |
| `blossom` | five-petal cherry blossoms (inline SVG) down the right edge and in the bottom-left corner (`::before`, strength via `--bloom-opacity`) | none |
| `rose` | a few still champagne bubbles up the right side (`::before`), plus rose-gold card rims, button rims, focus glow and title bar (`--rose-gold`) | none |

Rules for moving layers - breaking them makes the loop visibly jump:

- Moving layers extend past the viewport (e.g. `bottom: -1200px`) and animate one shared keyframe by a fixed distance: `deco-rise` (−1200px Y), `deco-fall` (600px X, 1200px Y), `deco-drift-x` (1200px X).
- Every tile in the layer must divide that distance on the moving axis (rise: heights divide 1200; fall: widths divide 600 and heights divide 1200; drift-x: widths divide 1200). Non-moving axes are free - use odd, coprime sizes so dots don't line up in columns.
- Shapes that aren't circles (petals, pines) are inline SVG `data:` URIs. Leave a transparent row at the edge of `repeat-x` SVG tiles, or the tile edge draws a seam line.

Calm mode stops the motion and drops these layers to 0.6 opacity; `prefers-reduced-motion` stops the motion.

## Adding a theme

1. Copy a `[data-theme]` block, rename the selector, recolor tokens (`--bg`, `--card-tint`, `--btn-base`, `--nav-active`, `--nav-text`, `--title-text`, the three text colors, `--field-border`, `--chip-bg`, `--overlay-bg`).
2. If retiring an old theme ID, chain a `.replace("oldId", "newId")` in `currentSettings()` in `themes.js`.
3. Add an entry to `THEMES` in `themes.js` - `bg`/`card`/`button` fields are just the Settings-picker swatch; keep them matching the CSS values.
4. Sanity-check: set it in Settings, flip variants, check contrast on buttons + nav.

## Quick verification loop

```
npm run dev → Settings → pick theme + variant → click around Hub/tasks
```

DevTools → Elements → `<html>` shows `data-theme`/`data-variant`/`data-calm`/`data-font` attributes; the computed pane shows which `--token` won. Calm mode overrides (`[data-calm="true"]` block ~line 391) ride on top - test with it on too.
