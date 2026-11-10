import { useState } from "react";
import {
  THEMES,
  PREMIUM_THEMES,
  PREMIUM_COLLECTIONS,
  SEASONS,
  VARIANTS,
  applyTheme,
} from "../../lib/themes";
import Chevron from "../ui/Chevron";
import Segmented from "./Segmented";
import { ViewSwap } from "./ViewSwap";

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
      label: s.name,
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
  // null: the pack list; a pack id: that pack's themes in place of the list
  const [openPack, setOpenPack] = useState(null);
  const pickTheme = (themeId, variantId = variant) => {
    setTheme(themeId);
    setVariant(variantId);
    applyTheme(themeId, variantId);
  };
  const open = PACKS.find((p) => p.id === openPack);

  return (
    <>
      <Segmented
        label="Intensity"
        options={VARIANTS.map((v) => ({ id: v.id, label: v.name }))}
        value={variant}
        onChange={(id) => pickTheme(theme, id)}
      />

      <ViewSwap viewKey={openPack ?? "packs"}>
      {open ? (
        <>
          <div className="flex flex-col items-start gap-2 mb-4">
            <button
              type="button"
              onClick={() => setOpenPack(null)}
              className="flex items-center gap-1 pill pill-hover rounded-full pl-2 pr-3 py-1 text-xs text-soft cursor-pointer"
            >
              <Chevron open={false} className="rotate-90!" />
              All packs
            </button>
            <span className="text-sm font-medium text-main">{open.label}</span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-x-3 gap-y-4">
            {open.list.map((t) => {
              const active = theme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => pickTheme(t.id)}
                  className="group flex flex-col items-center gap-1.5 text-center"
                >
                  {/* mini preview of the theme */}
                  <span
                    className={`relative w-full aspect-[4/3] rounded-xl overflow-hidden shadow-sm transition-all group-hover:brightness-105 ${
                      active
                        ? "ring-2 ring-(--btn-bottom) ring-offset-2 ring-offset-(--card-bg)"
                        : "ring-1 ring-(--card-border)"
                    }`}
                    style={{ background: t.bg }}
                  >
                    <span
                      className="absolute inset-x-2 top-2 bottom-5 rounded-md"
                      style={{ background: t.card }}
                    />
                    <span
                      className="absolute right-2 bottom-1.5 w-5 h-2.5 rounded-sm"
                      style={{ background: t.button }}
                    />
                  </span>
                  <span
                    className={`text-xs leading-tight ${active ? "text-main font-medium" : "text-soft"}`}
                  >
                    {t.name}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      ) : (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {PACKS.map(({ id: group, label, list }) => {
          const current = list.find((t) => t.id === theme);
          return (
            <button
              key={group}
              type="button"
              onClick={() => setOpenPack(group)}
              className="card w-full h-full p-3 flex items-center gap-3 text-left transition-all hover:brightness-110 cursor-pointer"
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
              <Chevron open={false} />
            </button>
          );
        })}
      </div>
      )}
      </ViewSwap>
    </>
  );
}
