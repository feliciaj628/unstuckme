import { useState } from "react";
import Popover from "../ui/Popover";
import ProjectPicker from "./ProjectPicker";
import { DIFFICULTIES, PRIORITIES } from "../../utils/TaskConstants";
import { useCategories } from "../../providers/categories";
import { toWorkMinutes } from "../../utils/taskTimer";

const PRESET_KEY = "quickAddPresets";

const DEFAULT_PRESETS = [
  "Exercise",
  "Drink water",
  "Read 20 min",
  "Take a walk",
  "Meditate",
];

// module scope: localStorage reads aren't pure, keep out of render
function loadPresets() {
  try {
    const saved = JSON.parse(localStorage.getItem(PRESET_KEY));
    if (Array.isArray(saved) && saved.length > 0) return saved;
  } catch {
    /* fall through */
  }
  return DEFAULT_PRESETS;
}

function savePresets(presets) {
  try {
    localStorage.setItem(PRESET_KEY, JSON.stringify(presets));
  } catch {
    /* private mode etc. */
  }
}

const selectCls = "field px-2 py-1 text-sm cursor-pointer w-full";

// inline add: type a name, hit Enter. ✨ holds saved quick-add presets; the ▾
// popover holds the extra fields (category, difficulty, priority, pin-to-focus);
// 📁 (when projects are passed) picks a project task or subtask instead:
// onAddFromProject(project, item, parent) adds a linked copy; inTodayOf(item)
// marks ones already in Today
export default function GoalAddBar({
  onAdd,
  pinArmed,
  onPinChange,
  inputRef,
  projects,
  onAddFromProject,
  inTodayOf,
}) {
  const [text, setText] = useState("");
  const [category, setCategory] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [priority, setPriority] = useState("");
  const [timeEstimate, setTimeEstimate] = useState("");
  const [workMinutes, setWorkMinutes] = useState("");
  const [presets, setPresets] = useState(loadPresets);
  const [newPreset, setNewPreset] = useState("");
  const { categories } = useCategories();

  const submit = () => {
    const name = text.trim();
    if (!name) return;
    onAdd({
      text: name,
      category,
      difficulty,
      priority,
      timeEstimate,
      workMinutes: toWorkMinutes(workMinutes),
      focus: pinArmed,
    });
    setText("");
    setCategory("");
    setDifficulty("");
    setPriority("");
    setTimeEstimate("");
    setWorkMinutes("");
    onPinChange?.(false);
  };

  const addPreset = (p) => {
    const name = (p ?? newPreset).trim();
    if (!name) return;
    onAdd({ text: name, focus: pinArmed });
    setNewPreset("");
    onPinChange?.(false);
  };

  const removePreset = (preset) => {
    const next = presets.filter((p) => p !== preset);
    setPresets(next);
    savePresets(next);
  };

  const savePreset = () => {
    const name = newPreset.trim();
    if (!name || presets.includes(name)) return;
    const next = [...presets, name];
    setPresets(next);
    savePresets(next);
    setNewPreset("");
  };

  return (
    <div className="flex gap-1.5 items-center mb-3">
      <input
        maxLength={2000}
        ref={inputRef}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
        placeholder="Add a goal…"
        className="field px-3 py-1.5 text-sm flex-1 min-w-0"
      />
      {projects && (
        <ProjectPicker
          projects={projects}
          onAdd={onAddFromProject}
          inTodayOf={inTodayOf}
        />
      )}
      <Popover
        align="right"
        panelClassName="w-64"
        button={({ toggle }) => (
          <button
            type="button"
            onClick={toggle}
            title="Quick adds"
            aria-label="Quick add a saved goal"
            className="pill pill-hover text-soft px-2.5 py-1.5 rounded text-sm cursor-pointer"
          >
            ✨
          </button>
        )}
      >
        {/* stays open so several presets can be added in a row */}
        <div className="flex flex-col gap-2">
          <p className="text-xs font-semibold text-faint uppercase">
            Quick adds
          </p>
          <div className="flex flex-col gap-1 max-h-48 overflow-y-auto">
            {presets.length === 0 && (
              <p className="text-sm text-soft italic px-1">
                No presets yet. Save one below.
              </p>
            )}
            {presets.map((preset) => (
              <div
                key={preset}
                className="flex items-center gap-1 pill rounded-md px-2 py-1 text-sm"
              >
                <button
                  type="button"
                  onClick={() => addPreset(preset)}
                  className="flex-1 text-left cursor-pointer hover:text-(--btn-bottom) transition-colors truncate"
                  title="Add as a goal"
                >
                  {preset}
                </button>
                <button
                  type="button"
                  onClick={() => removePreset(preset)}
                  className="cursor-pointer text-faint hover-danger text-xs shrink-0"
                  title="Remove preset"
                  aria-label={`Remove preset ${preset}`}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
          <div className="flex gap-1.5">
            <input
              value={newPreset}
              onChange={(e) => setNewPreset(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && savePreset()}
              placeholder="New preset"
              className="field px-2 py-1 text-sm flex-1 min-w-0"
            />
            <button
              type="button"
              onClick={savePreset}
              className="button px-2.5 py-1 rounded text-xs cursor-pointer"
            >
              Save
            </button>
          </div>
        </div>
      </Popover>
      <Popover
        align="right"
        panelClassName="w-64"
        button={({ toggle }) => (
          <button
            type="button"
            onClick={toggle}
            title="Goal options"
            aria-label="Goal options"
            className="pill pill-hover text-soft px-2.5 py-1.5 rounded text-sm cursor-pointer"
          >
            ▾
          </button>
        )}
      >
        {({ close }) => (
          <div className="flex flex-col gap-2">
            <div className="grid grid-cols-3 gap-2">
              <label className="text-xs text-soft">
                Category
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={selectCls}
                >
                  <option value="">None</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs text-soft">
                Difficulty
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  className={selectCls}
                >
                  <option value="">None</option>
                  {DIFFICULTIES.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs text-soft">
                Priority
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className={selectCls}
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
              <label className="text-xs text-soft">
                Estimate
                <input
                  maxLength={100}
                  value={timeEstimate}
                  onChange={(e) => setTimeEstimate(e.target.value)}
                  placeholder="how long to finish, e.g. 30 min"
                  className={selectCls}
                />
              </label>
              <label className="text-xs text-soft">
                Work for (minutes)
                <input
                  type="number"
                  min="1"
                  max="720"
                  inputMode="numeric"
                  value={workMinutes}
                  onChange={(e) => setWorkMinutes(e.target.value)}
                  placeholder="adds a timer, e.g. 15"
                  className={selectCls}
                />
              </label>
            </div>

            <label className="flex items-center gap-2 text-xs text-soft cursor-pointer">
              <input
                type="checkbox"
                checked={!!pinArmed}
                onChange={(e) => onPinChange?.(e.target.checked)}
              />
              📌 Pin as current focus
            </label>

            {/* the name lives in the input beside the menu; this adds it with
              the options above without going back to press Enter */}
            <button
              type="button"
              onClick={() => {
                submit();
                close();
              }}
              disabled={!text.trim()}
              title={text.trim() ? undefined : "Type a goal name first"}
              className="button px-3 py-1.5 rounded text-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {text.trim() ? `Add ${text.trim()}` : "Add goal"}
            </button>
          </div>
        )}
      </Popover>
    </div>
  );
}
