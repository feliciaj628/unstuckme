import { useState } from "react";
import { useLocalList } from "../../utils/localList";

// user-pinned links; each tile opens in a new tab.
// body only - SortableWidget draws the card + header around this
export default function PinnedLinks({ editMode = false }) {
  const { items, add, remove } = useLocalList("hubLinks");
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");

  const addLink = () => {
    const text = label.trim();
    let href = url.trim();
    if (!text || !href) return;
    if (!/^https?:\/\//i.test(href)) href = `https://${href}`;
    add({ label: text, url: href });
    setLabel("");
    setUrl("");
  };

  return (
    <div className="flex flex-col gap-2">
      {items.map((link) => (
        <a
          key={link.id}
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="group pill pill-hover rounded-md px-3 py-3 flex items-center gap-2 transition-colors"
        >
          <span className="flex-1 min-w-0">
            <span className="block text-sm font-semibold text-main truncate">
              🔗 {link.label}
            </span>
            <span className="block text-xs text-soft truncate mt-0.5">
              {link.url}
            </span>
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              remove(link.id);
            }}
            title="Remove"
            className="text-(--btn-bottom) opacity-0 group-hover:opacity-100 pointer-coarse:opacity-100 transition-opacity cursor-pointer"
          >
            ×
          </button>
        </a>
      ))}
      {items.length === 0 && (
        <p className="text-sm text-soft italic">
          {editMode ? "No links yet. Pin one below." : "No links pinned."}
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
          <button
            type="button"
            onClick={addLink}
            className="button px-3 py-1.5 rounded text-sm cursor-pointer self-end"
          >
            Add link
          </button>
        </div>
      )}
    </div>
  );
}
