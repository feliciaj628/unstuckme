import { useState } from "react";
import { DIFFICULTIES, PRIORITIES } from "../../utils/TaskConstants";
import { useCategories } from "../../providers/categories";
import { useCalm } from "../../providers/calm";
import { toWorkMinutes } from "../../utils/taskTimer";

const labelCls = "text-xs text-soft";
const fieldCls = "mt-0.5 field px-2 py-1 text-sm w-full";

// shared fields for both create and edit; calls onSubmit with all values.
// showDue: offer a due date (project tasks only: Today's goals are stored in
// fixed columns that have no place for one)
export default function TaskForm({
  task = {},
  onSubmit,
  onCancel,
  submitLabel = "Save",
  showDue = false,
}) {
  const [text, setText] = useState(task.text || "");
  const [category, setCategory] = useState(task.category || "");
  const [difficulty, setDifficulty] = useState(task.difficulty || "");
  const [timeEstimate, setTimeEstimate] = useState(task.timeEstimate || "");
  const [workMinutes, setWorkMinutes] = useState(task.workMinutes || "");
  const [description, setDescription] = useState(task.description || "");
  const [priority, setPriority] = useState(task.priority || "");
  const [due, setDue] = useState(task.due || "");
  const [showDetails, setShowDetails] = useState(false);
  const { categories } = useCategories();
  const calm = useCalm();
  // calm: fields beyond the name start hidden behind "More options"
  const detailsOpen = !calm.on || showDetails || Boolean(task.id);

  const submit = () => {
    if (!text.trim()) return;
    onSubmit({
      text: text.trim(),
      category,
      difficulty,
      priority,
      timeEstimate,
      workMinutes: toWorkMinutes(workMinutes),
      description,
      // cleared: undefined, so the saved task drops the field
      ...(showDue ? { due: due || undefined } : {}),
    });
  };

  return (
    <div className="flex flex-col gap-1.5">
      <label className={labelCls}>
        Name
        <input
          maxLength={2000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          placeholder="Task name"
          className={fieldCls}
        />
      </label>
      {/* calm: extra fields live behind an expander (edits show them open) */}
      {calm.on && !task.id && (
        <button
          type="button"
          onClick={() => setShowDetails(!showDetails)}
          className="text-left text-xs text-soft cursor-pointer hover:text-main"
        >
          {detailsOpen ? "▾ Hide details" : "▸ More options"}
        </button>
      )}

      {detailsOpen && (
        <>
          <div className="grid grid-cols-3 gap-2">
            <label className={labelCls}>
              Category
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={`${fieldCls} cursor-pointer`}
              >
                <option value="">None</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className={labelCls}>
              Difficulty
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className={`${fieldCls} cursor-pointer`}
              >
                <option value="">None</option>
                {DIFFICULTIES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>
            <label className={labelCls}>
              Priority
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className={`${fieldCls} cursor-pointer`}
              >
                <option value="">None</option>
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className={labelCls}>
              Estimate
              <input
                maxLength={100}
                type="text"
                value={timeEstimate}
                onChange={(e) => setTimeEstimate(e.target.value)}
                placeholder="how long to finish, e.g. 30 min"
                className={fieldCls}
              />
            </label>
            <label className={labelCls}>
              Work for (minutes)
              <input
                type="number"
                min="1"
                max="720"
                inputMode="numeric"
                value={workMinutes}
                onChange={(e) => setWorkMinutes(e.target.value)}
                placeholder="adds a timer, e.g. 15"
                className={fieldCls}
              />
            </label>
          </div>
          {showDue && (
            <label className={labelCls}>
              Due date
              <input
                type="date"
                value={due}
                onChange={(e) => setDue(e.target.value)}
                className={`${fieldCls} cursor-pointer`}
              />
            </label>
          )}
          <label className={labelCls}>
            Description
            <textarea
              maxLength={20000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional details..."
              rows={2}
              className={`${fieldCls} resize-none`}
            />
          </label>
        </>
      )}

      <div className="flex justify-end gap-2 mt-1">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="field px-3 py-1 text-sm cursor-pointer hover:chip"
          >
            Cancel
          </button>
        )}
        <button
          type="button"
          onClick={submit}
          className="button px-3 py-1 rounded text-sm cursor-pointer"
        >
          {submitLabel}
        </button>
      </div>
    </div>
  );
}
