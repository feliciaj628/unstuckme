import { useState } from "react";
import { useCategories } from "../../providers/categories";

export default function CategoriesPanel() {
  const { categories, emojis, addCategory, removeCategory, updateCategory } =
    useCategories();
  const [name, setName] = useState("");
  const [confirming, setConfirming] = useState(null);
  const [editing, setEditing] = useState(null); // category name being edited
  const [draftName, setDraftName] = useState("");
  const [draftEmoji, setDraftEmoji] = useState("");
  const [editError, setEditError] = useState("");

  const add = () => {
    if (!name.trim()) return;
    addCategory(name);
    setName("");
  };

  const startEdit = (c) => {
    setEditing(c);
    setDraftName(c);
    setDraftEmoji(emojis[c] || "");
    setEditError("");
    setConfirming(null);
  };

  const saveEdit = () => {
    if (updateCategory(editing, { name: draftName, emoji: draftEmoji })) {
      setEditing(null);
      setEditError("");
    } else {
      setEditError("Name can't be empty or a duplicate.");
    }
  };

  return (
    <>
      <div className="flex gap-2 mb-4">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
          placeholder="New category name"
          className="field px-3 py-1.5 text-sm flex-1 min-w-0"
        />
        <button
          onClick={add}
          className="button px-4 py-1.5 rounded text-sm cursor-pointer"
        >
          Add
        </button>
      </div>

      {/* one joined block: rows split by thin dividers, no gaps */}
      {categories.length > 0 && (
        <ul className="pill rounded-xl overflow-hidden flex flex-col divide-y divide-(--card-border)">
          {categories.map((c) =>
            editing === c ? (
              <li key={c} className="px-3 py-2 flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <input
                    value={draftEmoji}
                    onChange={(e) => setDraftEmoji(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && saveEdit()}
                    aria-label="Category emoji"
                    className="field w-14 text-center px-1 py-1.5 text-sm"
                  />
                  <input
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && saveEdit()}
                    autoFocus
                    className="field px-3 py-1.5 text-sm flex-1 min-w-0"
                  />
                  <button
                    className="text-sm font-bold text-main underline"
                    onClick={saveEdit}
                  >
                    Save
                  </button>
                  <button
                    className="text-sm text-soft underline"
                    onClick={() => setEditing(null)}
                  >
                    Cancel
                  </button>
                </div>
                {editError && (
                  <p className="text-xs text-danger">{editError}</p>
                )}
              </li>
            ) : (
              <li
                key={c}
                className="px-3 py-2 flex items-center justify-between"
              >
                <span className="text-sm text-main">
                  {emojis[c] || "🏷️"} {c}
                </span>
                {confirming === c ? (
                  <span className="flex gap-2 text-sm">
                    <span className="text-soft">
                      Tasks become Uncategorized.
                    </span>
                    <button
                      className="font-bold text-main underline"
                      onClick={() => {
                        removeCategory(c);
                        setConfirming(null);
                      }}
                    >
                      Delete
                    </button>
                    <button
                      className="text-soft underline"
                      onClick={() => setConfirming(null)}
                    >
                      Cancel
                    </button>
                  </span>
                ) : (
                  <span className="flex gap-1">
                    <button
                      className="text-sm text-soft hover:text-main underline px-2 py-1 -my-1 rounded-md cursor-pointer"
                      onClick={() => startEdit(c)}
                    >
                      Edit
                    </button>
                    <button
                      className="text-sm text-soft hover:text-main underline px-2 py-1 -my-1 rounded-md cursor-pointer"
                      onClick={() => setConfirming(c)}
                    >
                      Remove
                    </button>
                  </span>
                )}
              </li>
            ),
          )}
        </ul>
      )}
      {categories.length === 0 && (
        <p className="text-sm text-soft italic">
          No categories. Tasks will be Uncategorized.
        </p>
      )}
    </>
  );
}
