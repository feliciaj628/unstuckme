// one theme as a mini preview (page gradient, card, button). tapping the
// tile calls onPick
export function ThemeTile({ t, active, onPick }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={() => onPick(t.id)}
      className="group w-full flex flex-col items-center gap-1.5 text-center cursor-pointer"
    >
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
}

// the grid theme tiles sit in
export const TILE_GRID = "grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-x-3 gap-y-4";
