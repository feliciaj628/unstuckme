import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PageTitle from "../components/ui/PageTitle";
import { newId } from "../utils/ids";
import { parseWorkFor } from "../utils/taskTimer";

// three steps: dump everything, pick 1-3 for today (or let it pick), the
// rest is saved for later and comes back on the next dump.
// items survive leaving the page; this device only
const STORAGE_KEY = "brainDump";
const MAX_PICKS = 3;

const SUBTITLES = {
  dump: "Type everything on your mind. No sorting yet.",
  pick: `Pick 1–${MAX_PICKS} things for today. The rest waits.`,
  done: "That's today sorted.",
};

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

// up to n distinct items, random order
function pickRandom(list, n) {
  const pool = [...list];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, n);
}

function BrainDump({ setTasks }) {
  const [step, setStep] = useState("dump"); // dump | pick | done
  const [entry, setEntry] = useState("");
  // { id, text, later? }: later = saved from an earlier dump
  const [items, setItems] = useState(loadItems);
  const [picked, setPicked] = useState([]); // item ids, at most MAX_PICKS
  // last "add to today", undoable: { before, today, later, addedIds }
  const [result, setResult] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* private mode etc. */
    }
  }, [items]);

  const fresh = items.filter((i) => !i.later);
  const saved = items.filter((i) => i.later);

  const addItem = () => {
    const text = entry.trim();
    if (!text) return;
    setItems((prev) => [...prev, { id: newId(), text }]);
    setEntry("");
  };

  const renameItem = (id, text) =>
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, text } : item)),
    );

  const removeItem = (id) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
    setPicked((prev) => prev.filter((p) => p !== id));
  };

  const togglePick = (id) =>
    setPicked((prev) =>
      prev.includes(id)
        ? prev.filter((p) => p !== id)
        : prev.length < MAX_PICKS
          ? [...prev, id]
          : prev,
    );

  // pressing again rerolls
  const pickForMe = () =>
    setPicked(pickRandom(items, MAX_PICKS).map((i) => i.id));

  // picks join Today's goals; everything else is kept for later
  const addToToday = () => {
    const today = items.filter((i) => picked.includes(i.id));
    if (today.length === 0) return;
    const later = items
      .filter((i) => !picked.includes(i.id))
      .map((i) => ({ ...i, later: true }));
    const added = today.map((i) => ({
      id: newId(),
      text: i.text,
      category: "",
      difficulty: "",
      priority: "",
      timeEstimate: "",
      workMinutes: parseWorkFor(i.text),
      done: false,
      description: "",
      subtasks: [],
    }));
    setTasks((prev) => [...prev, ...added]);
    setResult({ before: items, today, later, addedIds: added.map((t) => t.id) });
    setItems(later);
    setPicked([]);
    setStep("done");
  };

  // takes the goals back out of Today and returns to picking
  const undo = () => {
    if (!result) return;
    const ids = new Set(result.addedIds);
    setTasks((prev) => prev.filter((t) => !ids.has(t.id)));
    setItems(result.before);
    setPicked(result.today.map((i) => i.id));
    setResult(null);
    setStep("pick");
  };

  const dumpMore = () => {
    setResult(null);
    setStep("dump");
  };

  const stepNumber = { dump: 1, pick: 2, done: 3 }[step];

  return (
    <div className="py-8 px-4">
      <PageTitle subtitle={SUBTITLES[step]} className="mb-8">
        Brain Dump
      </PageTitle>

      <div className="mx-auto max-w-3xl card p-6">
        <p className="text-xs text-soft mb-4" aria-live="polite">
          Step {stepNumber} of 3
        </p>

        {step === "dump" && (
          <>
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
              <>
                <ItemList items={fresh} onRename={renameItem} onRemove={removeItem} />
                {saved.length > 0 && (
                  <>
                    <h2 className="text-xs font-semibold text-soft mt-4 mb-1">
                      Saved for later
                    </h2>
                    <ItemList items={saved} onRename={renameItem} onRemove={removeItem} />
                  </>
                )}
              </>
            )}

            <div className="flex justify-end mt-4">
              <button
                type="button"
                onClick={() => {
                  addItem();
                  setStep("pick");
                }}
                disabled={items.length === 0 && !entry.trim()}
                className="button rounded-md px-4 py-1.5 text-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Done →
              </button>
            </div>
          </>
        )}

        {step === "pick" && (
          <>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-sm text-soft">
                {picked.length} of {MAX_PICKS} picked
              </span>
              <button
                type="button"
                onClick={pickForMe}
                className="pill pill-hover rounded-md px-3 py-1 text-sm cursor-pointer"
              >
                🎲 {picked.length > 0 ? "Pick again for me" : "Pick for me"}
              </button>
            </div>

            <ul className="flex flex-col gap-1">
              {items.map((item) => {
                const on = picked.includes(item.id);
                const full = !on && picked.length >= MAX_PICKS;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => togglePick(item.id)}
                      aria-pressed={on}
                      disabled={full}
                      className={`w-full text-left rounded-md px-3 py-1.5 text-sm transition-colors ${
                        on
                          ? "pill font-semibold text-main ring-2 ring-(--btn-bottom)"
                          : "pill pill-hover text-main"
                      } ${full ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
                    >
                      {on ? "✓ " : ""}
                      {item.text}
                      {item.later && (
                        <span className="ml-2 text-xs text-faint font-normal">
                          saved
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="flex justify-between gap-2 mt-4">
              <button
                type="button"
                onClick={() => setStep("dump")}
                className="pill pill-hover rounded-md px-3 py-1.5 text-sm cursor-pointer"
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={addToToday}
                disabled={picked.length === 0}
                className="button rounded-md px-4 py-1.5 text-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {picked.length === 0
                  ? "Pick at least one"
                  : `Add ${picked.length} to Today →`}
              </button>
            </div>
          </>
        )}

        {step === "done" && result && (
          <>
            <h2 className="text-sm font-semibold text-main mb-1">
              ✓ Added to Today's goals
            </h2>
            <ul className="flex flex-col gap-1 mb-4">
              {result.today.map((item) => (
                <li key={item.id} className="pill rounded-md px-3 py-1.5 text-sm">
                  {item.text}
                </li>
              ))}
            </ul>

            {result.later.length > 0 ? (
              <>
                <h2 className="text-sm font-semibold text-main mb-1">
                  Saved for later ({result.later.length})
                </h2>
                <p className="text-xs text-soft mb-2">
                  Out of your head and kept here. They'll be waiting next time
                  you brain dump.
                </p>
                <ul className="flex flex-col gap-1">
                  {result.later.map((item) => (
                    <li
                      key={item.id}
                      className="pill rounded-md px-3 py-1.5 text-sm text-soft"
                    >
                      {item.text}
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="text-sm text-soft">Nothing left over.</p>
            )}

            <div className="flex flex-wrap justify-between gap-2 mt-4">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={undo}
                  className="pill pill-hover rounded-md px-3 py-1.5 text-sm cursor-pointer"
                >
                  Undo
                </button>
                <button
                  type="button"
                  onClick={dumpMore}
                  className="pill pill-hover rounded-md px-3 py-1.5 text-sm cursor-pointer"
                >
                  Add more
                </button>
              </div>
              <Link
                to="/hub"
                className="button rounded-md px-4 py-1.5 text-sm cursor-pointer"
              >
                Go to Hub →
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function ItemList({ items, onRename, onRemove }) {
  if (items.length === 0) return null;
  return (
    <ul className="flex flex-col gap-1">
      {items.map((item) => (
        <EditableItem
          key={item.id}
          item={item}
          onRename={onRename}
          onRemove={onRemove}
        />
      ))}
    </ul>
  );
}

// click the text to edit it; Enter or clicking away saves, Escape (or
// clearing it out) keeps the old text
function EditableItem({ item, onRename, onRemove }) {
  const [draft, setDraft] = useState(item.text);
  const commit = () => {
    const text = draft.trim();
    if (text && text !== item.text) onRename(item.id, text);
    else setDraft(item.text);
  };
  return (
    <li className="flex items-center gap-2 pill rounded-md px-3 py-1 text-sm">
      <input
        maxLength={2000}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") {
            setDraft(item.text);
            requestAnimationFrame(() => e.target.blur());
          }
        }}
        aria-label={`Edit ${item.text}`}
        title="Click to edit"
        className="flex-1 min-w-0 bg-transparent rounded px-1 py-0.5 outline-none hover:bg-(--pill-hover) focus:ring-2 focus:ring-(--btn-bottom)"
      />
      <button
        type="button"
        onClick={() => onRemove(item.id)}
        aria-label={`Remove ${item.text}`}
        title="Remove"
        className="cursor-pointer text-soft hover:text-(--text-main)"
      >
        ✕
      </button>
    </li>
  );
}

export default BrainDump;
