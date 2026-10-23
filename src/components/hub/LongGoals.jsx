import { useState } from "react";
import { useLocalList } from "../../utils/localList";
import { localDateKey } from "../../utils/dates";

// long-running goals ("resolutions" that can start any day), always on the
// hub as a quiet reminder. no deadlines, progress bars or day counts - just
// the goal, why it matters, and when it started.
// body only - SortableWidget draws the card + header around this

function formatStart(dateKey) {
  const d = new Date(`${dateKey}T12:00:00`);
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
}

function GoalForm({ goal = {}, submitLabel, onSubmit, onCancel }) {
  const [text, setText] = useState(goal.text || "");
  const [why, setWhy] = useState(goal.why || "");
  const [startedOn, setStartedOn] = useState(goal.startedOn || localDateKey());

  const submit = () => {
    if (!text.trim()) return;
    onSubmit({ text: text.trim(), why: why.trim(), startedOn });
  };
  const keys = (e) => {
    if (e.key === "Enter") submit();
    if (e.key === "Escape") onCancel();
  };

  return (
    <div className="flex flex-col gap-2">
      <input
        className="field text-sm"
        placeholder="The goal, e.g. Read more books"
        aria-label="Goal"
        value={text}
        autoFocus
        onChange={(e) => setText(e.target.value)}
        onKeyDown={keys}
      />
      <input
        className="field text-sm"
        placeholder="Why it matters to you (optional)"
        aria-label="Why it matters"
        value={why}
        onChange={(e) => setWhy(e.target.value)}
        onKeyDown={keys}
      />
      <label className="text-xs text-soft flex items-center gap-2">
        Started
        <input
          type="date"
          className="field px-2 py-1 text-sm cursor-pointer"
          value={startedOn}
          onChange={(e) => e.target.value && setStartedOn(e.target.value)}
        />
      </label>
      <div className="flex gap-2 self-end">
        <button
          type="button"
          onClick={onCancel}
          className="text-sm text-soft pill-hover rounded px-3 py-1.5 cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={submit}
          className="button px-3 py-1.5 rounded text-sm cursor-pointer"
        >
          {submitLabel}
        </button>
      </div>
    </div>
  );
}

// the add box only shows while Customize is on, like quotes and links
export default function LongGoals({ editMode = false }) {
  const { items, add, remove, update } = useLocalList("longGoals");
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);

  return (
    <div className="flex flex-col gap-2">
      {items.map((goal) =>
        editingId === goal.id ? (
          <GoalForm
            key={goal.id}
            goal={goal}
            submitLabel="Save"
            onSubmit={(changes) => {
              update(goal.id, changes);
              setEditingId(null);
            }}
            onCancel={() => setEditingId(null)}
          />
        ) : (
          <div
            key={goal.id}
            className="group pill rounded-md px-4 py-3 flex items-start gap-3"
          >
            <span className="text-lg leading-none mt-0.5" aria-hidden="true">
              🌱
            </span>
            <span className="flex-1 min-w-0">
              <span className="block font-semibold text-main">{goal.text}</span>
              {goal.why && (
                <span className="block text-sm text-soft mt-0.5">{goal.why}</span>
              )}
              <span className="block text-xs text-faint mt-1">
                Since {formatStart(goal.startedOn)}
              </span>
            </span>
            <span className="flex gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100 transition-opacity">
              <button
                type="button"
                onClick={() => setEditingId(goal.id)}
                title="Edit goal"
                aria-label="Edit goal"
                className="text-soft hover:text-main cursor-pointer px-1"
              >
                ✎
              </button>
              <button
                type="button"
                onClick={() => remove(goal.id)}
                title="Remove goal"
                aria-label="Remove goal"
                className="text-(--btn-bottom) cursor-pointer px-1"
              >
                ×
              </button>
            </span>
          </div>
        ),
      )}

      {items.length === 0 && !adding && (
        <p className="text-sm text-soft italic">
          Something bigger you're working toward. Start it any day, no
          deadline.{!editMode && " Add one with Customize."}
        </p>
      )}

      {editMode &&
        (adding ? (
          <GoalForm
            submitLabel="Add goal"
            onSubmit={(goal) => {
              add(goal);
              setAdding(false);
            }}
            onCancel={() => setAdding(false)}
          />
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="w-full border-2 border-dashed border-(--field-border-lite) rounded-md px-3 py-2 flex items-center justify-center gap-2 text-sm text-soft hover:text-main hover:border-(--btn-base) transition-colors cursor-pointer"
          >
            + Add a long-term goal
          </button>
        ))}
    </div>
  );
}
