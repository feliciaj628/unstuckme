// a pack at a glance: overlapping mini swatches of its themes, then "+N"
// for any past max
export function PackSwatches({ list, max = list.length, className = "flex" }) {
  return (
    <span className={`-space-x-2 shrink-0 ${className}`} aria-hidden="true">
      {list.slice(0, max).map((t) => (
        <span
          key={t.id}
          className="relative w-6 h-6 rounded-full overflow-hidden border-2 border-(--card-border) shadow-sm"
          style={{ background: t.bg }}
        >
          <span
            className="absolute right-0.5 bottom-0.5 w-2 h-2 rounded-full"
            style={{ background: t.button }}
          />
        </span>
      ))}
      {list.length > max && (
        <span className="w-6 h-6 rounded-full pill text-[10px] text-soft grid place-items-center border-2 border-(--card-border)">
          +{list.length - max}
        </span>
      )}
    </span>
  );
}
