import { isIncludedPack } from "../../utils/myThemes";

// adds a pack to My Themes (+), or shows it's there (✓, tap to take it out).
// free packs are always included, so they get a quiet label instead
export function AddPackButton({ pack, added, onToggle, label }) {
  if (isIncludedPack(pack)) {
    return <span className="text-xs text-soft px-2 shrink-0">Included</span>;
  }
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={added}
      aria-label={added ? `Remove ${label} from My Themes` : `Add ${label} to My Themes`}
      title={added ? "In My Themes · tap to remove" : "Add to My Themes"}
      className={`w-8 h-8 shrink-0 rounded-full grid place-items-center cursor-pointer transition-colors ${
        added
          ? "bg-(--btn-bottom)/25 text-main"
          : "pill pill-hover text-soft hover:text-main"
      }`}
    >
      <svg
        viewBox="0 0 16 16"
        className="w-3.5 h-3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {added ? <path d="M3 8.5l3.2 3L13 4.5" /> : <path d="M8 3v10M3 8h10" />}
      </svg>
    </button>
  );
}
