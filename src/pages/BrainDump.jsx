import { useState } from "react";
import PageTitle from "../components/ui/PageTitle";

const SKIP = "__skip";

// kept outside render scope: event handlers use impure values freely
const newId = () => Date.now() + Math.random();

function BrainDump({ tasks, setTasks, projects, setProjects }) {
  const [entry, setEntry] = useState("");
  const [items, setItems] = useState([]); // { id, text }

  const addItem = () => {
    const text = entry.trim();
    if (!text) return;
    setItems((prev) => [...prev, { id: newId(), text }]);
    setEntry("");
  };

  const removeItem = (id) =>
    setItems((prev) => prev.filter((item) => item.id !== id));

  const sortItem = (id, destination) => {
    const item = items.find((i) => i.id === id);
    if (!item) return;
    removeItem(id);
    if (destination === SKIP) return;

    if (destination === "goal") {
      setTasks([
        ...tasks,
        {
          id: newId(),
          text: item.text,
          category: "",
          difficulty: "",
          timeEstimate: "",
          done: false,
          description: "",
          subtasks: [],
        },
      ]);
      return;
    }

    // destination is a project id
    setProjects(
      projects.map((p) =>
        String(p.id) === destination
          ? {
              ...p,
              tasks: [
                ...p.tasks,
                {
                  id: newId(),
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
  };

  return (
    <div className="py-8 px-4">
      <PageTitle subtitle="Type everything on your mind, then sort it where it belongs." className="mb-8">
        Brain Dump
      </PageTitle>

      <div className="mx-auto max-w-3xl card p-6">
        <input
          value={entry}
          onChange={(e) => setEntry(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addItem()}
          autoFocus
          placeholder="Type a thought and press Enter…"
          className="field px-3 py-2 w-full mb-4"
        />

        {items.length === 0 ? (
          <p className="text-sm text-soft italic text-center py-6">
            Nothing dumped yet — just start typing above.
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
    </div>
  );
}

export default BrainDump;
