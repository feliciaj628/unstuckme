import { useState } from "react";

// refine: turn the vague "not good enough" feeling into named weak spots -
// each one becomes a concrete fix step on the task
export function Refine({ task, updateTask, onDone }) {
  const [text, setText] = useState("");
  const fixes = task.subtasks.filter((s) => s.fixup);

  const add = () => {
    if (!text.trim()) return;
    updateTask(task.id, {
      subtasks: [
        ...task.subtasks,
        { id: Date.now(), done: false, text: `Fix: ${text.trim()}`, fixup: true },
      ],
    });
    setText("");
  };

  return (
    <div className="flex flex-col gap-2 py-1">
      <p className="text-xs text-soft">
        You already have a draft. "Not good enough" is a feeling, not a step.
        Name the specific spots that could be better (a paragraph, a section, a
        detail). Each one becomes a fix you can actually do.
      </p>
      {fixes.length > 0 && (
        <ol className="flex flex-col gap-1 text-sm">
          {fixes.map((s, i) => (
            <li
              key={s.id}
              className={`flex items-center gap-2 ${
                s.done ? "line-through text-soft" : ""
              }`}
            >
              <span className="text-xs text-faint shrink-0">{i + 1}.</span>
              <span className="flex-1">{s.text}</span>
            </li>
          ))}
        </ol>
      )}
      <input
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && add()}
        placeholder={
          fixes.length === 0
            ? "e.g. The intro paragraph rambles"
            : "Another weak spot, then Enter"
        }
        className="field px-2 py-1 text-sm w-full"
      />
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={add}
          className="chip px-3 py-1 rounded text-sm cursor-pointer hover:brightness-95"
        >
          Add fix
        </button>
        <button
          type="button"
          onClick={onDone}
          disabled={fixes.length === 0}
          className="button px-3 py-1 rounded text-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Done listing
        </button>
      </div>
    </div>
  );
}
