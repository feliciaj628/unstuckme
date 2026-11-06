import { useState } from "react";

export function BreakItDown({ task, updateTask, onDone }) {
  const [text, setText] = useState("");
  const add = () => {
    if (!text.trim()) return;
    updateTask(task.id, {
      subtasks: [
        ...task.subtasks,
        { id: Date.now(), done: false, text: text.trim() },
      ],
    });
    setText("");
  };
  return (
    <div className="flex flex-col gap-2 py-1">
      <p className="text-xs text-soft">
        List a few small steps, easiest one first. Each should feel
        doable on its own.
      </p>
      {task.subtasks.length > 0 && (
        <ol className="flex flex-col gap-1 text-sm">
          {task.subtasks.map((s, i) => (
            <li
              key={s.id}
              className={`flex gap-1.5 ${s.done ? "line-through text-soft" : ""}`}
            >
              {i === 0 && !s.done && (
                <span className="text-xs text-faint shrink-0 pt-0.5">start →</span>
              )}
              {s.text}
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
          task.subtasks.length === 0
            ? "The tiniest first step, e.g. open the doc"
            : "Next small step, then Enter"
        }
        className="field px-2 py-1 text-sm w-full"
      />
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={add}
          className="chip px-3 py-1 rounded text-sm cursor-pointer hover:brightness-95"
        >
          Add step
        </button>
        <button
          type="button"
          onClick={onDone}
          disabled={task.subtasks.length === 0}
          className="button px-3 py-1 rounded text-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Done
        </button>
      </div>
    </div>
  );
}
