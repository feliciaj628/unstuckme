import { useState } from "react";

// exposure: list micro-exposures from easiest to hardest, then do step one
export function Exposure({ task, updateTask, onDone }) {
  const [text, setText] = useState("");
  const [step, setStep] = useState(0);
  const ladder = task.subtasks.filter((s) => s.exposure);

  const add = () => {
    if (!text.trim()) return;
    updateTask(task.id, {
      subtasks: [
        ...task.subtasks,
        { id: Date.now(), done: false, text: text.trim(), exposure: true },
      ],
    });
    setText("");
  };
  const markDone = (id) => {
    updateTask(task.id, {
      subtasks: task.subtasks.map((s) =>
        s.id === id ? { ...s, done: true } : s,
      ),
    });
    setStep((n) => n + 1);
  };

  return (
    <div className="flex flex-col gap-2 py-1">
      <p className="text-xs text-soft">
        List tiny exposures, easiest first, like "just open the doc". Each one
        you do makes the next less scary.
      </p>
      {ladder.length > 0 && (
        <ol className="flex flex-col gap-1 text-sm">
          {ladder.map((s, i) => (
            <li
              key={s.id}
              className={`flex items-center gap-2 ${
                s.done ? "line-through text-soft" : ""
              } ${i === step && !s.done ? "font-semibold text-main" : ""}`}
            >
              <button
                type="button"
                onClick={() => !s.done && markDone(s.id)}
                aria-pressed={!!s.done}
                aria-label={`${s.done ? "Done" : "Mark done"}: ${s.text}`}
                className={`chip w-4 h-4 rounded-full border border-soft shrink-0 flex items-center justify-center text-[10px] leading-none ${
                  s.done ? "text-success cursor-default" : "cursor-pointer"
                }`}
                title={s.done ? "Done" : "Mark this exposure done"}
              >
                {s.done ? "✓" : ""}
              </button>
              <span className="flex-1">
                {i + 1}. {s.text}
              </span>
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
          ladder.length === 0
            ? "e.g. Just open the doc, nothing else"
            : "Next step, a little bigger"
        }
        className="field px-2 py-1 text-sm w-full"
      />
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={add}
          className="chip px-3 py-1 rounded text-sm cursor-pointer hover:brightness-95"
        >
          Add exposure
        </button>
        <button
          type="button"
          onClick={onDone}
          disabled={ladder.length === 0 || !ladder.some((s) => s.done)}
          className="button px-3 py-1 rounded text-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Done for today
        </button>
      </div>
    </div>
  );
}
