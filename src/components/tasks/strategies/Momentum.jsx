import { useState } from "react";

// build momentum: knock out a small, unrelated win first, then ride it
// into the big task. Saved as the first step so the order stays visible.
export function Momentum({ task, updateTask, onDone }) {
  const [text, setText] = useState("");
  const submit = () => {
    if (!text.trim()) return;
    updateTask(task.id, {
      subtasks: [
        ...task.subtasks,
        { id: Date.now(), done: false, text: `Warm up: ${text.trim()}`, firstStep: true },
      ],
    });
    onDone();
  };
  return (
    <div className="flex flex-col gap-2 py-1">
      <p className="text-xs text-soft">
        Don't start with this one. Pick something small and unrelated you can
        finish in a few minutes. One quick win gets you moving, then come back.
      </p>
      <input
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
        placeholder="e.g. Wash three dishes"
        className="field px-2 py-1 text-sm w-full"
      />
      <button
        type="button"
        onClick={submit}
        className="button px-3 py-1 rounded text-sm cursor-pointer self-end"
      >
        Save the warm-up
      </button>
    </div>
  );
}
