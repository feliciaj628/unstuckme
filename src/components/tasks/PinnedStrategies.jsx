import { useState } from "react";
import { Link } from "react-router-dom";
import Popover from "../ui/Popover";
import { START_NEEDS, startNeedLink } from "../../utils/StartNeeds";

// pinned go-to strategies; each tile links to its /start flow or page.
// custom strategies (name + optional description/link) live in localStorage
// next to the pinned ones. favorites (useFavoriteStrategies) and customs
// (useLocalList("customStrategies")) are owned by the Hub so it can tell
// when the widget is empty. body only - SortableWidget draws the card + header
export default function PinnedStrategies({
  editMode = false,
  favoriteStrategies,
  customs,
}) {
  const { favorites, pinned, toggleFavorite } = favoriteStrategies;
  const [cTitle, setCTitle] = useState("");
  const [cDesc, setCDesc] = useState("");
  const [cUrl, setCUrl] = useState("");
  const unpinned = START_NEEDS.filter((n) => !favorites.includes(n.id));

  const addCustom = (close) => {
    const title = cTitle.trim();
    if (!title) return;
    let url = cUrl.trim();
    if (url && !/^https?:\/\//i.test(url)) url = `https://${url}`;
    customs.add({ title, desc: cDesc.trim(), url });
    setCTitle("");
    setCDesc("");
    setCUrl("");
    close?.();
  };

  const pinPicker = editMode && (
    <Popover
      panelClassName="w-64"
      button={({ toggle }) => (
        <button
          type="button"
          onClick={toggle}
          className="w-full border-2 border-dashed border-(--field-border-lite) rounded-md px-3 py-2.5 flex items-center justify-center gap-2 text-sm text-soft hover:text-main hover:border-(--btn-base) transition-colors cursor-pointer"
        >
          + Pin strategy
        </button>
      )}
    >
      <div className="flex flex-col gap-0.5 max-h-72 overflow-y-auto">
        {unpinned.map((n) => (
          <button
            key={n.id}
            type="button"
            onClick={() => toggleFavorite(n.id)}
            className="text-left px-2 py-1.5 rounded text-sm pill-hover cursor-pointer"
          >
            <span className="text-main">
              {n.emoji} {n.title}
            </span>
          </button>
        ))}
        {unpinned.length === 0 && (
          <p className="text-sm text-soft italic px-2 py-1">
            Everything's already pinned.
          </p>
        )}
      </div>
    </Popover>
  );

  // "+ your own" tile - opens the small custom form (Customize mode only)
  const addCustomTile = editMode && (
    <Popover
      panelClassName="w-64"
      button={({ toggle }) => (
        <button
          type="button"
          onClick={toggle}
          className="w-full border-2 border-dashed border-(--field-border-lite) rounded-md px-3 py-2 flex items-center justify-center gap-1.5 text-sm text-soft hover:text-main hover:border-(--btn-base) transition-colors cursor-pointer"
        >
          + Add your own
        </button>
      )}
    >
      {({ close }) => (
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            addCustom(close);
          }}
        >
          <input
            className="field text-sm"
            placeholder="Name"
            value={cTitle}
            onChange={(e) => setCTitle(e.target.value)}
            autoFocus
          />
          <input
            className="field text-sm"
            placeholder="Description (optional)"
            value={cDesc}
            onChange={(e) => setCDesc(e.target.value)}
          />
          <input
            className="field text-sm"
            placeholder="Link (optional)"
            value={cUrl}
            onChange={(e) => setCUrl(e.target.value)}
          />
          <button
            type="submit"
            disabled={!cTitle.trim()}
            className="button px-3 py-1.5 rounded text-sm cursor-pointer self-end disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Add strategy
          </button>
        </form>
      )}
    </Popover>
  );

  // shared tile chrome; custom tiles remove with × instead of the ★ unpin.
  // tiles show the title only; the description stays as a hover tooltip
  const tileCls =
    "group pill pill-hover rounded-md px-3 py-2.5 flex items-center gap-2 transition-colors";
  const customTileBody = (s) => (
    <>
      <span className="flex-1 min-w-0 text-sm text-main truncate">
        💡 {s.title}
      </span>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          customs.remove(s.id);
        }}
        title="Remove"
        aria-label={`Remove ${s.title}`}
        className="text-(--btn-bottom) opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100 transition-opacity cursor-pointer"
      >
        ×
      </button>
    </>
  );
  const renderCustom = (s) =>
    s.url ? (
      <a
        key={s.id}
        href={s.url}
        target="_blank"
        rel="noopener noreferrer"
        title={s.desc || s.url}
        className={tileCls}
      >
        {customTileBody(s)}
      </a>
    ) : (
      <div key={s.id} title={s.desc || undefined} className={tileCls}>
        {customTileBody(s)}
      </div>
    );

  return (
    <div>
      {pinned.length === 0 && customs.items.length === 0 ? (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-soft italic">
            {editMode
              ? "Nothing pinned yet. Pin a strategy below, star one on the Get Started page, or add your own."
              : "Nothing pinned yet. Star one on the Get Started page."}
          </p>
          {pinPicker}
          {addCustomTile}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2">
          {pinned.map((n) => (
            <Link
              key={n.id}
              to={startNeedLink(n)}
              state={{ from: "/hub" }}
              title={n.desc}
              className={tileCls}
            >
              <span className="flex-1 min-w-0 text-sm text-main truncate">
                {n.emoji} {n.title}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  toggleFavorite(n.id);
                }}
                title="Unpin"
                aria-label={`Unpin ${n.title}`}
                className="text-(--btn-bottom) opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100 transition-opacity cursor-pointer"
              >
                ★
              </button>
            </Link>
          ))}
          {customs.items.map(renderCustom)}
          {/* pin picker + add-your-own live as tiles at the end of the grid */}
          {pinPicker}
          {addCustomTile}
        </div>
      )}
    </div>
  );
}
