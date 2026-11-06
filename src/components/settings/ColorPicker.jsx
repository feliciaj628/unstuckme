import { useEffect, useRef, useState } from "react";
import {
  THEMES,
  PREMIUM_THEMES,
  PREMIUM_COLLECTIONS,
  SEASONS,
  VARIANTS,
  applyTheme,
} from "../../lib/themes";
import Chevron from "../ui/Chevron";

const byId = (ids) =>
  ids.map((id) => THEMES.find((t) => t.id === id)).filter(Boolean);

// theme packs in display order: Classic, each premium collection, any
// premium theme no collection claims, then the seasonal packs
function buildPacks() {
  const seasonal = new Set(SEASONS.flatMap((s) => s.themes));
  const collected = new Set(PREMIUM_COLLECTIONS.flatMap((c) => c.themes));
  const main = THEMES.filter((t) => !seasonal.has(t.id));
  return [
    {
      id: "free",
      label: "Classic",
      list: main.filter((t) => !PREMIUM_THEMES.includes(t.id)),
    },
    ...PREMIUM_COLLECTIONS.map((c) => ({
      id: `collection-${c.id}`,
      label: `${c.name} ✦`,
      list: byId(c.themes),
    })),
    {
      id: "premium",
      label: "More ✦",
      list: main.filter(
        (t) => PREMIUM_THEMES.includes(t.id) && !collected.has(t.id),
      ),
    },
    ...SEASONS.map((s) => ({
      id: `season-${s.id}`,
      label: `${s.name} · Seasonal`,
      list: byId(s.themes),
    })),
  ].filter(({ list }) => list.length);
}

const PACKS = buildPacks();

export default function ColorPicker() {
  const [theme, setTheme] = useState(
    () => document.documentElement.dataset.theme || "frost",
  );
  const [variant, setVariant] = useState(
    () => document.documentElement.dataset.variant || "balanced",
  );
  // one theme pack open at a time; its themes show in a panel under the
  // pack grid so opening one never reflows the other pack cards
  const [openPack, setOpenPack] = useState(null);
  // on one column the panel can land far below the tapped card; bring it up
  const panelRef = useRef(null);
  useEffect(() => {
    if (openPack)
      panelRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [openPack]);
  const pickTheme = (themeId, variantId = variant) => {
    setTheme(themeId);
    setVariant(variantId);
    applyTheme(themeId, variantId);
  };
  const open = PACKS.find((p) => p.id === openPack);

  return (
    <>
      {/* intensity bar, sticky so it stays in reach while scrolling themes */}
      <div className="sticky top-3 z-10 -mx-2 px-2 pb-3 mb-4 backdrop-blur-sm">
        <div className="card p-3 flex items-center gap-3 shadow-lg">
          <span className="text-xs font-semibold text-soft uppercase tracking-wide shrink-0">
            Intensity
          </span>
          <div className="flex gap-2 flex-1">
            {VARIANTS.map((v) => {
              const active = variant === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => pickTheme(theme, v.id)}
                  className={`flex-1 py-1.5 rounded-lg text-sm transition-all ${
                    active ? "button" : "pill pill-hover text-soft"
                  }`}
                >
                  {v.name}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {PACKS.map(({ id: group, label, list }) => {
          const packOpen = openPack === group;
          const current = list.find((t) => t.id === theme);
          return (
            <button
              key={group}
              type="button"
              onClick={() => setOpenPack(packOpen ? null : group)}
              aria-expanded={packOpen}
              className={`card w-full h-full p-3 flex items-center gap-3 text-left transition-all hover:brightness-110 cursor-pointer ${
                packOpen ? "ring-2 ring-(--btn-bottom)" : ""
              }`}
            >
              <span className="flex-1 min-w-0">
                <span className="block font-bold text-sm text-main sm:truncate">
                  {label}
                </span>
                <span className="block text-xs text-soft sm:truncate">
                  {list.length} themes ·{" "}
                  {current ? `Current: ${current.name}` : "Tap to browse"}
                </span>
              </span>
              {/* quick look at the pack: a few mini swatches */}
              <span className="flex -space-x-2 shrink-0" aria-hidden="true">
                {list.slice(0, 4).map((t) => (
                  <span
                    key={t.id}
                    className="relative w-7 h-7 rounded-full overflow-hidden border-2 border-(--card-border) shadow-sm"
                    style={{ background: t.bg }}
                  >
                    <span
                      className="absolute right-0.5 bottom-0.5 w-2.5 h-2.5 rounded-full"
                      style={{ background: t.button }}
                    />
                  </span>
                ))}
                {list.length > 4 && (
                  <span className="w-7 h-7 rounded-full pill text-[10px] text-soft flex items-center justify-center border-2 border-(--card-border)">
                    +{list.length - 4}
                  </span>
                )}
              </span>
              <Chevron open={packOpen} />
            </button>
          );
        })}
      </div>
      {open && (
        <div ref={panelRef} className="mt-4 scroll-mt-24">
          <p className="text-xs font-semibold text-soft uppercase tracking-wide mb-2">
            {open.label}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {open.list.map((t) => {
              const active = theme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => pickTheme(t.id)}
                  className={`card p-4 flex items-center gap-3 text-left transition-all hover:brightness-110 ${
                    active ? "ring-2 ring-(--btn-bottom)" : ""
                  }`}
                >
                  {/* mini preview of the theme */}
                  <span
                    className="relative w-12 h-12 rounded-lg shrink-0 overflow-hidden shadow-inner"
                    style={{ background: t.bg }}
                  >
                    <span
                      className="absolute inset-x-1.5 top-1.5 bottom-4 rounded-md"
                      style={{ background: t.card }}
                    />
                    <span
                      className="absolute right-1.5 bottom-1.5 w-4 h-2.5 rounded-sm"
                      style={{ background: t.button }}
                    />
                  </span>

                  <span className="flex-1">
                    <span className="block font-bold text-sm text-main leading-tight">
                      {t.name}
                    </span>
                    <span className="block text-xs text-soft">
                      {active ? "Currently applied" : "Tap to apply"}
                    </span>
                  </span>

                  {active && <span className="text-lg">✓</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
