import { useState } from "react";

// suggested categories offered as chips alongside any the user made; their
// emoji marks the group heading (custom ones get 🔗); links show no icon
const SUGGESTED = [
  { name: "Music", emoji: "🎵" },
  { name: "Motivation", emoji: "💪" },
  { name: "Study", emoji: "📚" },
  { name: "Videos", emoji: "🎬" },
];
const SUGGESTED_CATEGORIES = SUGGESTED.map((c) => c.name);
const UNCATEGORIZED = "Other";
const emojiFor = (name) =>
  SUGGESTED.find((c) => c.name.toLowerCase() === name?.trim().toLowerCase())
    ?.emoji ?? "🔗";

// user-pinned links, optionally grouped by a category ("Music",
// "Motivation"...); each tile opens in a new tab.
// list: the useLocalList("hubLinks") API, owned by the Hub so it can tell
// when the widget is empty.
// body only - SortableWidget draws the card + header around this
export default function PinnedLinks({ editMode = false, list }) {
  const { items, add, remove, update } = list;
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const [category, setCategory] = useState("");
  // "+ New" swaps the chips' custom slot for a small name box
  const [customOpen, setCustomOpen] = useState(false);
  // the link being edited in place (Customize), with its draft name + URL
  const [editing, setEditing] = useState(null);
  const [draftLabel, setDraftLabel] = useState("");
  const [draftUrl, setDraftUrl] = useState("");

  const usedCategories = [
    ...new Set(items.map((l) => l.category?.trim()).filter(Boolean)),
  ];
  const categoryOptions = [
    ...usedCategories,
    ...SUGGESTED_CATEGORIES.filter(
      (c) => !usedCategories.some((u) => u.toLowerCase() === c.toLowerCase()),
    ),
  ];

  const withScheme = (href) =>
    /^https?:\/\//i.test(href) ? href : `https://${href}`;

  const addLink = () => {
    const text = label.trim();
    const typedUrl = url.trim();
    if (!text || !typedUrl) return;
    const href = withScheme(typedUrl);
    // reuse an existing category's spelling when only the case differs
    const typed = category.trim();
    const match = usedCategories.find(
      (c) => c.toLowerCase() === typed.toLowerCase(),
    );
    add({ label: text, url: href, category: match || typed });
    setLabel("");
    setUrl("");
    // a new category is now a chip of its own; keep it picked for the next link
    setCustomOpen(false);
  };

  const startEdit = (link) => {
    setEditing(link.id);
    setDraftLabel(link.label);
    setDraftUrl(link.url);
  };
  const saveEdit = () => {
    const text = draftLabel.trim();
    const href = draftUrl.trim();
    if (!text || !href) return;
    update(editing, { label: text, url: withScheme(href) });
    setEditing(null);
  };
  const editKeys = (e) => {
    if (e.key === "Enter") saveEdit();
    if (e.key === "Escape") setEditing(null);
  };

  // groups in first-used order; uncategorized links go last. with no
  // categories at all the list renders flat, like before
  const groups = usedCategories.map((name) => ({
    name,
    links: items.filter((l) => l.category?.trim() === name),
  }));
  const loose = items.filter((l) => !l.category?.trim());
  if (loose.length) groups.push({ name: UNCATEGORIZED, links: loose });
  const showHeadings = usedCategories.length > 0;

  const renderLink = (link) =>
    editMode && editing === link.id ? (
      <div key={link.id} className="pill rounded-md p-2 flex flex-col gap-2">
        <input
          className="field text-sm"
          placeholder="Name"
          aria-label="Link name"
          value={draftLabel}
          onChange={(e) => setDraftLabel(e.target.value)}
          onKeyDown={editKeys}
          autoFocus
        />
        <input
          className="field text-sm"
          placeholder="URL"
          aria-label="Link URL"
          value={draftUrl}
          onChange={(e) => setDraftUrl(e.target.value)}
          onKeyDown={editKeys}
        />
        <div className="flex gap-2 self-end">
          <button
            type="button"
            onClick={() => setEditing(null)}
            className="text-sm text-soft pill-hover rounded px-3 py-1 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={saveEdit}
            disabled={!draftLabel.trim() || !draftUrl.trim()}
            className="button px-3 py-1 rounded text-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Save
          </button>
        </div>
      </div>
    ) : (
      <a
        key={link.id}
        href={link.url}
        target="_blank"
        rel="noopener noreferrer"
        title={link.url}
        className="group pill pill-hover rounded-md px-3 py-2 flex items-center gap-2 transition-colors"
      >
        <span className="flex-1 min-w-0 text-sm text-main truncate">
          {link.label}
        </span>
        {editMode && (
          <select
            aria-label={`Category for ${link.label}`}
            value={link.category?.trim() || ""}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onChange={(e) => update(link.id, { category: e.target.value })}
            className="field text-xs max-w-28 shrink-0"
          >
            <option value="">{UNCATEGORIZED}</option>
            {categoryOptions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        )}
        {editMode && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              startEdit(link);
            }}
            title="Edit link"
            aria-label={`Edit ${link.label}`}
            className="text-soft hover:text-main cursor-pointer px-0.5"
          >
            ✎
          </button>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            remove(link.id);
          }}
          title="Remove"
          aria-label={`Remove ${link.label}`}
          className="text-(--btn-bottom) opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100 transition-opacity cursor-pointer"
        >
          ×
        </button>
      </a>
    );

  return (
    <div className="flex flex-col gap-2">
      {groups.map((group) => (
        <div key={group.name} className="flex flex-col gap-2">
          {showHeadings && (
            <p className="text-xs font-semibold text-soft uppercase tracking-wide mt-1">
              {group.name !== UNCATEGORIZED && (
                <span aria-hidden="true">{emojiFor(group.name)} </span>
              )}
              {group.name}
            </p>
          )}
          {group.links.map(renderLink)}
        </div>
      ))}
      {items.length === 0 && (
        <p className="text-sm text-soft italic">
          {editMode
            ? "No links yet. Pin one below."
            : "No links pinned yet. Add study music, motivational videos, or other helpful links."}
        </p>
      )}
      {editMode && (
        <div className="flex flex-col gap-2">
          <div className="flex gap-2">
            <input
              className="field flex-1 min-w-0 text-sm"
              placeholder="Label"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addLink()}
            />
            <input
              className="field flex-1 min-w-0 text-sm"
              placeholder="URL"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addLink()}
            />
          </div>
          {/* category: tap a chip (or + New for your own); None = no group */}
          <div
            className="flex flex-wrap gap-1.5"
            role="radiogroup"
            aria-label="Link category"
          >
            {[
              { name: "", label: "None" },
              ...categoryOptions.map((c) => ({
                name: c,
                label: `${emojiFor(c)} ${c}`,
              })),
            ].map((c) => {
              const selected =
                !customOpen &&
                category.trim().toLowerCase() === c.name.toLowerCase();
              return (
                <button
                  key={c.name || "none"}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    setCustomOpen(false);
                    setCategory(c.name);
                  }}
                  className={`text-xs rounded-full px-2.5 py-1 cursor-pointer transition-colors ${
                    selected
                      ? "pill font-semibold text-main shadow-sm"
                      : "chip text-soft hover:text-main"
                  }`}
                >
                  {c.label}
                </button>
              );
            })}
            <button
              type="button"
              role="radio"
              aria-checked={customOpen}
              onClick={() => {
                setCustomOpen(true);
                setCategory("");
              }}
              className={`text-xs rounded-full px-2.5 py-1 cursor-pointer transition-colors ${
                customOpen
                  ? "pill font-semibold text-main shadow-sm"
                  : "chip text-soft hover:text-main"
              }`}
            >
              + New
            </button>
          </div>
          <div className="flex gap-2 items-center">
            {customOpen ? (
              <input
                className="field flex-1 min-w-0 text-sm"
                placeholder="New category name"
                aria-label="New category name"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addLink()}
                autoFocus
              />
            ) : (
              <span className="flex-1" />
            )}
            <button
              type="button"
              onClick={addLink}
              className="button px-3 py-1.5 rounded text-sm cursor-pointer shrink-0"
            >
              Add link
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
