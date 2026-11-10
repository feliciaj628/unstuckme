import { useState } from "react";
import Popover from "../ui/Popover";
import ProjectPicker from "./ProjectPicker";
import { DIFFICULTIES, PRIORITIES } from "../../utils/TaskConstants";
import { useCategories } from "../../providers/categories";
import { toWorkMinutes } from "../../utils/taskTimer";
import { localDateKey } from "../../utils/dates";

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

// inline add: type a name, hit Enter. everything else lives in one ▾ menu:
// - Add to Today / Tomorrow: tomorrow's goals wait in Coming up and join
//   Today's goals on their own when the day comes; it stays on until
//   switched back, so a few can be jotted down in a row (the ▾ then reads
//   "Tomorrow ▾")
// - Details: category, difficulty, priority, estimate, timer, pin-to-focus
// - Quick adds: saved presets
// - Projects (when projects are passed): pick a project task or subtask;
//   onAddFromProject(project, item, parent) adds a linked copy;
//   inTodayOf(item) marks ones already in Today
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
  const [forTomorrow, setForTomorrow] = useState(false);
  const tomorrowKey = () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return localDateKey(d);
  };
  // goals added now: tomorrow's (never pinned as today's focus) or today's
  const when = () =>
    forTomorrow
      ? { deferredUntil: tomorrowKey(), focus: false }
      : { focus: pinArmed };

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
      ...when(),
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
    onAdd({ text: name, ...when() });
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

  // the one menu beside the input: Today/Tomorrow up top, then tabs
  const [tab, setTab] = useState("details"); // details | quick | projects
  const tabs = [
    { id: "details", label: "Details" },
    { id: "quick", label: "Quick adds" },
    ...(projects ? [{ id: "projects", label: "Projects" }] : []),
  ];
  const segment = (on) =>
    `flex-1 text-xs px-2 py-1 rounded-md cursor-pointer transition-colors ${
      on
        ? "pill font-semibold text-main shadow-sm"
        : "text-soft hover:text-main"
    }`;

  return (
    <div className="flex gap-1.5 items-center mb-3">
      <input
        maxLength={2000}
        ref={inputRef}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
        placeholder={forTomorrow ? "Add for tomorrow…" : "Add a goal…"}
        className="field px-3 py-1.5 text-sm flex-1 min-w-0"
      />
      <Popover
        align="right"
        panelClassName="w-80"
        button={({ toggle }) => (
          <button
            type="button"
            onClick={toggle}
            title="Options: today or tomorrow, details, quick adds, projects"
            aria-label="Goal options"
            className={`px-2.5 py-1.5 rounded text-sm cursor-pointer whitespace-nowrap ${
              forTomorrow ? "button" : "pill pill-hover text-soft"
            }`}
          >
            {forTomorrow ? "Tomorrow ▾" : "▾"}
          </button>
        )}
      >
        {({ close }) => (
          <div className="flex flex-col gap-3">
            {/* when what you add is for; stays until switched back */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-soft shrink-0">Add to</span>
              <div className="flex flex-1 gap-1 rounded-lg chip p-0.5">
                <button
                  type="button"
                  onClick={() => setForTomorrow(false)}
                  aria-pressed={!forTomorrow}
                  className={segment(!forTomorrow)}
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => setForTomorrow(true)}
                  aria-pressed={forTomorrow}
                  className={segment(forTomorrow)}
                >
                  Tomorrow
                </button>
              </div>
            </div>

            <div
              className="flex gap-3 border-b border-(--field-border-lite)"
              role="tablist"
            >
              {tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={`text-xs pb-1.5 -mb-px border-b-2 cursor-pointer ${
                    tab === t.id
                      ? "border-(--btn-bottom) text-main font-semibold"
                      : "border-transparent text-soft hover:text-main"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {tab === "projects" && projects && (
              <ProjectPicker
                projects={projects}
                onAdd={onAddFromProject}
                inTodayOf={inTodayOf}
              />
            )}

            {/* stays open so several presets can be added in a row */}
            {tab === "quick" && (
              <div className="flex flex-col gap-2">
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
            )}

            {tab === "details" && (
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

                {/* tomorrow's goals are never today's focus */}
                {!forTomorrow && (
                  <label className="flex items-center gap-2 text-xs text-soft cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!!pinArmed}
                      onChange={(e) => onPinChange?.(e.target.checked)}
                    />
                    📌 Pin as current focus
                  </label>
                )}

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
          </div>
        )}
      </Popover>
    </div>
  );
}
