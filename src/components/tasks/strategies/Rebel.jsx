import { useState } from "react";

// rebel: reverse psychology - you are NOT allowed to do the task itself,
// only the trivial precursor step. Rebelling "upward" does the rest.
export function Rebel({ task, updateTask, onDone }) {
  const [text, setText] = useState("");
  const submit = () => {
    if (!text.trim()) return;
    updateTask(task.id, {
      subtasks: [
        ...task.subtasks,
        {
          id: Date.now(),
          done: false,
          text: `Only this, nothing more: ${text.trim()}`,
          firstStep: true,
        },
      ],
    });
    onDone();
  };
  return (
    <div className="flex flex-col gap-2 py-1">
      <p className="text-xs text-soft">
        You're officially banned from doing this task. You're only allowed the
        tiny precursor: "I'm not going to the store, I'm just getting
        dressed." What's your not-the-task step?
      </p>
      <input
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
        placeholder="e.g. Just put my shoes on"
        className="field px-2 py-1 text-sm w-full"
      />
      <button
        type="button"
        onClick={submit}
        className="button px-3 py-1 rounded text-sm cursor-pointer self-end"
      >
        Ban the task
      </button>
    </div>
  );
}
