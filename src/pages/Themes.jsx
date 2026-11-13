import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import PageTitle from "../components/ui/PageTitle";
import Chevron from "../components/ui/Chevron";
import Segmented from "../components/settings/Segmented";
import { AddPackButton } from "../components/settings/AddPackButton";
import { PackSwatches } from "../components/settings/PackSwatches";
import { ThemeTile, TILE_GRID } from "../components/settings/ThemeTile";
import { VARIANTS, PACKS, packLabel, themeById } from "../lib/themes";
import { useMyThemes } from "../utils/myThemes";
import { useThemeChoice } from "../utils/useThemeChoice";

// the catalog as the page shows it: label with ✦, theme objects in order
const SHELF = PACKS.map((pack) => ({
  pack,
  label: packLabel(pack),
  list: pack.themes.map(themeById).filter(Boolean),
}));

// Browse all themes: every pack as a row with its swatches and a + that adds
// it to My Themes (Settings > Theme). tapping a row opens it to show its
// themes, which you can tap to try
export default function Themes() {
  const { theme, variant, pick } = useThemeChoice();
  const { hasPack, togglePack } = useMyThemes();
  // the pack you're trying a theme from starts open
  const [open, setOpen] = useState(() => {
    const current = PACKS.find((p) => p.themes.includes(theme));
    return new Set(current ? [current.id] : []);
  });
  const toggleOpen = (id) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const location = useLocation();
  const navigate = useNavigate();
  // came from Settings > Theme (its Browse all link): Back returns there
  // with Theme open again. otherwise back to wherever you came from; a
  // direct visit goes to Settings
  const leave = () => {
    if (location.state?.from === "colors") {
      navigate("/settings", { replace: true, state: { open: "theme" } });
    } else if (location.key !== "default") {
      navigate(-1);
    } else {
      navigate("/settings");
    }
  };

  return (
    <div className="py-8 px-4">
      <PageTitle
        subtitle="Open a pack to try its themes. Tap + to add the pack to My Themes."
        className="mb-6"
      >
        Themes
      </PageTitle>

      <div className="mx-auto max-w-3xl card p-6">
        <button
          type="button"
          onClick={leave}
          className="mb-4 flex items-center gap-1 pill pill-hover rounded-full pl-2 pr-3 py-1 text-xs text-soft cursor-pointer"
        >
          <Chevron open={false} className="rotate-90!" />
          Back
        </button>

        <Segmented
          label="Intensity"
          options={VARIANTS.map((v) => ({ id: v.id, label: v.name }))}
          value={variant}
          onChange={(id) => pick(theme, id)}
        />

        <ul className="grid grid-cols-1 sm:grid-cols-2 sm:grid-flow-row-dense gap-3 items-start">
          {SHELF.map(({ pack, label, list }) => {
            const isOpen = open.has(pack.id);
            const current = list.find((t) => t.id === theme);
            return (
              <li key={pack.id} className={`card ${isOpen ? "sm:col-span-2" : ""}`}>
                <div className="flex items-center gap-2 pr-3">
                  <button
                    type="button"
                    onClick={() => toggleOpen(pack.id)}
                    aria-expanded={isOpen}
                    className="flex-1 min-w-0 p-3 flex items-center gap-3 text-left cursor-pointer"
                  >
                    <Chevron open={isOpen} />
                    <span className="flex-1 min-w-0">
                      <span className="block font-bold text-sm text-main sm:truncate">
                        {label}
                      </span>
                      <span className="block text-xs text-soft sm:truncate">
                        {list.length} themes
                        {current && ` · Trying ${current.name}`}
                      </span>
                    </span>
                    <PackSwatches list={list} max={4} className="hidden sm:flex" />
                  </button>
                  <AddPackButton
                    pack={pack}
                    added={hasPack(pack)}
                    onToggle={() => togglePack(pack)}
                    label={label}
                  />
                </div>
                {isOpen && (
                  <div className={`${TILE_GRID} px-3 pb-4 pt-1`}>
                    {list.map((t) => (
                      <ThemeTile key={t.id} t={t} active={theme === t.id} onPick={pick} />
                    ))}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
