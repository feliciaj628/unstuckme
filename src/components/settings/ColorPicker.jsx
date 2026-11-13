import { useState } from "react";
import { Link } from "react-router-dom";
import { VARIANTS, PACKS, packLabel, themeById } from "../../lib/themes";
import Chevron from "../ui/Chevron";
import Segmented from "./Segmented";
import { PackSwatches } from "./PackSwatches";
import { ThemeTile, TILE_GRID } from "./ThemeTile";
import { ViewSwap } from "./ViewSwap";
import { useMyThemes } from "../../utils/myThemes";
import { useThemeChoice } from "../../utils/useThemeChoice";

const CARD =
  "card w-full h-full p-3 flex items-center gap-3 text-left transition-all hover:brightness-110 cursor-pointer";

// Settings > Theme (My Themes): intensity, then a card per pack you have
// (Classic, then the ones you added) with a few swatches, and Browse all
// themes. opening a card swaps the cards for that pack's themes
export default function ColorPicker() {
  const { theme, variant, pick } = useThemeChoice();
  const { myPacks, hasPack } = useMyThemes();
  // null: the pack cards; a pack id: that pack's themes in their place
  const [openPack, setOpenPack] = useState(null);
  const open = myPacks.find((p) => p.id === openPack);
  // the Browse card: a peek at packs you haven't added, one theme each
  const notAdded = PACKS.filter((p) => !hasPack(p));
  const teasers = notAdded.map((p) => themeById(p.themes[0])).filter(Boolean);

  return (
    <>
      <Segmented
        label="Intensity"
        options={VARIANTS.map((v) => ({ id: v.id, label: v.name }))}
        value={variant}
        onChange={(id) => pick(theme, id)}
      />

      <ViewSwap viewKey={open ? open.id : "packs"}>
        {open ? (
          <>
            <div className="flex flex-col items-start gap-2 mb-4">
              <button
                type="button"
                onClick={() => setOpenPack(null)}
                className="flex items-center gap-1 pill pill-hover rounded-full pl-2 pr-3 py-1 text-xs text-soft cursor-pointer"
              >
                <Chevron open={false} className="rotate-90!" />
                My Themes
              </button>
              <span className="text-sm font-medium text-main">{packLabel(open)}</span>
            </div>
            <div className={TILE_GRID}>
              {open.themes.map(themeById).filter(Boolean).map((t) => (
                <ThemeTile key={t.id} t={t} active={theme === t.id} onPick={pick} />
              ))}
            </div>
          </>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {myPacks.map((pack) => {
              const list = pack.themes.map(themeById).filter(Boolean);
              const current = list.find((t) => t.id === theme);
              return (
                <button
                  key={pack.id}
                  type="button"
                  onClick={() => setOpenPack(pack.id)}
                  className={CARD}
                >
                  <span className="flex-1 min-w-0">
                    <span className="block font-bold text-sm text-main sm:truncate">
                      {packLabel(pack)}
                    </span>
                    <span className="block text-xs text-soft sm:truncate">
                      {list.length} themes
                      {current && ` · Current: ${current.name}`}
                    </span>
                  </span>
                  <PackSwatches list={list} max={4} />
                  <Chevron open={false} />
                </button>
              );
            })}
            <Link to="/themes" state={{ from: "colors" }} className={`${CARD} border-dashed`}>
              <span className="flex-1 min-w-0">
                <span className="block font-bold text-sm text-main sm:truncate">
                  Browse all themes
                </span>
                <span className="block text-xs text-soft sm:truncate">
                  {notAdded.length > 0
                    ? `${notAdded.length} more packs to add`
                    : "You have every pack"}
                </span>
              </span>
              <PackSwatches list={teasers} max={4} />
              <Chevron open={false} />
            </Link>
          </div>
        )}
      </ViewSwap>
    </>
  );
}
