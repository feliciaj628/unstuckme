import { useState } from "react";
import { useLocalList } from "../../utils/localList";

// saved quotes shown as a small stack on the hub; the add form hides behind
// a dashed "+ Add quote" tile to keep the widget quiet.
// body only - SortableWidget draws the card + header around this
export default function FavoriteQuotes({ editMode = false }) {
  const { items, add, remove } = useLocalList("hubQuotes");
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState("");
  const [author, setAuthor] = useState("");

  const addQuote = () => {
    const quote = text.trim();
    if (!quote) return;
    add({ text: quote, author: author.trim() });
    setText("");
    setAuthor("");
    setAdding(false);
  };

  return (
    <div className="flex flex-col gap-2">
      {items.map((q) => (
        <div
          key={q.id}
          className="group pill rounded-md px-4 py-3 flex items-start gap-2"
        >
          <span className="flex-1 min-w-0">
            <span className="block text-sm text-main leading-relaxed">
              “{q.text}”
            </span>
            {q.author && (
              <span className="block text-xs text-soft mt-1">
                · {q.author}
              </span>
            )}
          </span>
          <button
            type="button"
            onClick={() => remove(q.id)}
            title="Remove"
            className="text-(--btn-bottom) opacity-0 group-hover:opacity-100 pointer-coarse:opacity-100 transition-opacity cursor-pointer"
          >
            ×
          </button>
        </div>
      ))}
      {items.length === 0 && !adding && (
        <p className="text-sm text-soft italic">
          No quotes yet. Save one below.
        </p>
      )}

      {editMode && (adding ? (
        <div className="flex flex-col gap-2">
          <input
            className="field text-sm"
            placeholder="Quote"
            value={text}
            autoFocus
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") addQuote();
              if (e.key === "Escape") setAdding(false);
            }}
          />
          <input
            className="field text-sm"
            placeholder="Author (optional)"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") addQuote();
              if (e.key === "Escape") setAdding(false);
            }}
          />
          <div className="flex gap-2 self-end">
            <button
              type="button"
              onClick={() => setAdding(false)}
              className="text-sm text-soft pill-hover rounded px-3 py-1.5 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={addQuote}
              className="button px-3 py-1.5 rounded text-sm cursor-pointer"
            >
              Add quote
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="w-full border-2 border-dashed border-(--field-border-lite) rounded-md px-3 py-2.5 flex items-center justify-center gap-2 text-sm text-soft hover:text-main hover:border-(--btn-base) transition-colors cursor-pointer"
        >
          + Add quote
        </button>
      ))}
    </div>
  );
}
