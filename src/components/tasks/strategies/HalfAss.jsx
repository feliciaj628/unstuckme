import { useState } from "react";

// permission-slip: define the sloppy version and save it as the first step
export function HalfAss({ task, updateTask, onDone }) {
  const [text, setText] = useState("");
  const submit = () => {
    if (!text.trim()) return;
    updateTask(task.id, {
      subtasks: [
        ...task.subtasks,
        { id: Date.now(), done: false, text: text.trim(), firstStep: true },
      ],
      // note the permission in the description so it stays with the task
      description: task.description
        ? task.description
        : "Permission to half-ass this. The bar is a sloppy version, not a good one.",
    });
    onDone();
  };
  return (
    <div className="flex flex-col gap-2 py-1">
      <p className="text-xs text-soft">
        What would the half-assed version look like? Ugly counts. Done counts
        more than good.
      </p>
      <input
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
        placeholder="e.g. Write 3 messy sentences, no editing"
        className="field px-2 py-1 text-sm w-full"
      />
      <button
        type="button"
        onClick={submit}
        className="button px-3 py-1 rounded text-sm cursor-pointer self-end"
      >
        Save the sloppy version
      </button>
    </div>
  );
}
