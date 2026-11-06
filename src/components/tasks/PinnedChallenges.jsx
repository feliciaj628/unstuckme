import { Link } from "react-router-dom";
import Popover from "../ui/Popover";
import { CHALLENGES } from "../challenges/challengeData";

// pinned challenges; each tile opens that challenge's setup on the
// Challenges page. favorites: the Hub's useFavoriteChallenges API (pins are
// made with the ☆ on the Challenges page, or the picker here in Customize).
// body only - SortableWidget draws the card + header around this
export default function PinnedChallenges({ editMode = false, favorites }) {
  const { favorites: ids, pinned, toggleFavorite } = favorites;
  const unpinned = CHALLENGES.filter((c) => !ids.includes(c.id));

  const pinPicker = editMode && (
    <Popover
      panelClassName="w-64"
      button={({ toggle }) => (
        <button
          type="button"
          onClick={toggle}
          className="w-full border-2 border-dashed border-(--field-border-lite) rounded-md px-3 py-2.5 flex items-center justify-center gap-2 text-sm text-soft hover:text-main hover:border-(--btn-base) transition-colors cursor-pointer"
        >
          + Pin challenge
        </button>
      )}
    >
      <div className="flex flex-col gap-0.5 max-h-72 overflow-y-auto">
        {unpinned.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => toggleFavorite(c.id)}
            className="text-left px-2 py-1.5 rounded text-sm pill-hover cursor-pointer"
          >
            <span className="font-semibold text-main">
              {c.emoji} {c.title}
            </span>
          </button>
        ))}
        {unpinned.length === 0 && (
          <p className="text-sm text-soft italic px-2 py-1">
            Every challenge is already pinned.
          </p>
        )}
      </div>
    </Popover>
  );

  return (
    <div className="flex flex-col gap-2">
      {pinned.map((c) => (
        <div
          key={c.id}
          className="group pill pill-hover rounded-md px-3 py-2.5 flex items-center gap-2 transition-colors"
        >
          <Link
            to="/challenges"
            state={{ from: "/hub", pick: c.id }}
            title={c.desc}
            className="flex-1 min-w-0 flex items-center gap-2 text-sm text-main"
          >
            <span aria-hidden="true">{c.emoji}</span>
            <span className="truncate">{c.title}</span>
          </Link>
          {editMode && (
            <button
              type="button"
              onClick={() => toggleFavorite(c.id)}
              title="Unpin"
              aria-label={`Unpin ${c.title}`}
              className="text-(--btn-bottom) cursor-pointer px-1"
            >
              ★
            </button>
          )}
        </div>
      ))}
      {pinned.length === 0 && (
        <p className="text-sm text-soft italic">
          No challenges pinned yet. Pin one below, or star one on the Challenges
          page.
        </p>
      )}
      {pinPicker}
    </div>
  );
}
