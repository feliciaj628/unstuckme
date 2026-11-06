import { useState } from "react";

// ease the transition: trade something small to make the switch less abrupt
export function Transition({ task, updateTask, onDone }) {
  const [text, setText] = useState("");
  const submit = () => {
    if (!text.trim()) return;
    updateTask(task.id, {
      subtasks: [
        ...task.subtasks,
        { id: Date.now(), done: false, text: `Ease in: ${text.trim()}`, firstStep: true },
      ],
    });
    onDone();
  };
  return (
    <div className="flex flex-col gap-2 py-1">
      <p className="text-xs text-soft">
        Switching is the hard part. What can you compromise to make starting
        easier? e.g. "start on the couch, not the desk" or "just 10 minutes,
        then I can stop".
      </p>
      <input
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
        placeholder="e.g. Start where I'm already sitting"
        className="field px-2 py-1 text-sm w-full"
      />
      <button
        type="button"
        onClick={submit}
        className="button px-3 py-1 rounded text-sm cursor-pointer self-end"
      >
        Save as the on-ramp
      </button>
    </div>
  );
}
