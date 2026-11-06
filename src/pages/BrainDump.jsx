import { useEffect, useRef, useState } from "react";
import PageTitle from "../components/ui/PageTitle";
import { newId } from "../utils/ids";

const SKIP = "__skip";
// unsorted items survive leaving the page; this device only
const STORAGE_KEY = "brainDump";
const TOAST_MS = 6000;

function loadItems() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved)
      ? saved.filter((i) => i && typeof i.text === "string")
      : [];
  } catch {
    return [];
  }
}

function BrainDump({ projects, setTasks, setProjects }) {
  const [entry, setEntry] = useState("");
  const [items, setItems] = useState(loadItems); // { id, text }
  // last sort, undoable: { item, index, destination, addedId, label }
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* private mode etc. */
    }
  }, [items]);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const showToast = (next) => {
    clearTimeout(toastTimer.current);
    setToast(next);
    toastTimer.current = setTimeout(() => setToast(null), TOAST_MS);
  };

  const addItem = () => {
    const text = entry.trim();
    if (!text) return;
    setItems((prev) => [...prev, { id: newId(), text }]);
    setEntry("");
  };

  const removeItem = (id) =>
    setItems((prev) => prev.filter((item) => item.id !== id));

  const sortItem = (id, destination) => {
    const index = items.findIndex((i) => i.id === id);
    const item = items[index];
    if (!item) return;
    removeItem(id);
    if (destination === SKIP) {
      showToast({ item, index, destination, label: "Skipped" });
      return;
    }

    const addedId = newId();
    if (destination === "goal") {
      setTasks((prev) => [
        ...prev,
        {
          id: addedId,
          text: item.text,
          category: "",
          difficulty: "",
          timeEstimate: "",
          done: false,
          description: "",
          subtasks: [],
        },
      ]);
      showToast({ item, index, destination, addedId, label: "Added to Goals" });
      return;
    }

    // destination is a project id
    const project = projects.find((p) => String(p.id) === destination);
    setProjects((prev) =>
      prev.map((p) =>
        String(p.id) === destination
          ? {
              ...p,
              tasks: [
                ...p.tasks,
                {
                  id: addedId,
                  text: item.text,
                  category: "",
                  difficulty: "",
                  done: false,
                  description: "",
                  subtasks: [],
                },
              ],
            }
          : p,
      ),
    );
    showToast({
      item,
      index,
      destination,
      addedId,
      label: `Added to ${project?.name ?? "project"}`,
    });
  };

  // puts the item back where it was and takes back what sorting added
  const undo = () => {
    if (!toast) return;
    const { item, index, destination, addedId } = toast;
    setItems((prev) =>
      prev.some((i) => i.id === item.id)
        ? prev
        : [...prev.slice(0, index), item, ...prev.slice(index)],
    );
    if (destination === "goal") {
      setTasks((prev) => prev.filter((t) => t.id !== addedId));
    } else if (destination !== SKIP) {
      setProjects((prev) =>
        prev.map((p) =>
          String(p.id) === destination
            ? { ...p, tasks: p.tasks.filter((t) => t.id !== addedId) }
            : p,
        ),
      );
    }
    clearTimeout(toastTimer.current);
    setToast(null);
  };

  return (
    <div className="py-8 px-4">
      <PageTitle subtitle="Type everything on your mind, then sort it where it belongs." className="mb-8">
        Brain Dump
      </PageTitle>

      <div className="mx-auto max-w-3xl card p-6">
        <input
          maxLength={2000}
          value={entry}
          onChange={(e) => setEntry(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addItem()}
          autoFocus
          placeholder="Type a thought and press Enter…"
          className="field px-3 py-2 w-full mb-4"
        />

        {items.length === 0 ? (
          <p className="text-sm text-soft italic text-center py-6">
            Nothing dumped yet. Just start typing above.
          </p>
        ) : (
          <ul className="flex flex-col gap-1">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex items-center gap-2 pill rounded-md px-3 py-1.5 text-sm"
              >
                <span className="flex-1 min-w-0 truncate">{item.text}</span>
                <select
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) sortItem(item.id, e.target.value);
                  }}
                  className="field px-1.5 py-0.5 text-xs cursor-pointer hover:chip"
                  title="Sort into…"
                  aria-label={`Sort ${item.text} into…`}
                >
                  <option value="">Sort into…</option>
                  <option value="goal">Goals</option>
                  {projects.map((p) => (
                    <option key={p.id} value={String(p.id)}>
                      {p.name}
                    </option>
                  ))}
                  <option value={SKIP}>Skip</option>
                </select>
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  aria-label={`Remove ${item.text}`}
                  title="Remove"
                  className="cursor-pointer text-soft hover:text-(--text-main)"
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}

        {items.length > 0 && (
          <p className="text-xs text-soft mt-3">
            {items.length} item{items.length === 1 ? "" : "s"} left to sort
          </p>
        )}
      </div>

      {/* brief "sorted" note with undo */}
      <div
        role="status"
        aria-live="polite"
        className="fixed bottom-6 left-1/2 -translate-x-1/2 z-30 max-w-[90vw]"
      >
        {toast && (
          <div className="card-solid shadow-lg rounded-full pl-4 pr-1.5 py-1 flex items-center gap-3 text-sm">
            <span className="text-main truncate">
              {toast.label}: “{toast.item.text}”
            </span>
            <button
              type="button"
              onClick={undo}
              className="button rounded-full px-3 py-1 text-xs cursor-pointer shrink-0"
            >
              Undo
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default BrainDump;
