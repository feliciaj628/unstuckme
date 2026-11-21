import { useState } from "react";
import { Link } from "react-router-dom";
import Toggle from "../ui/Toggle";
import { localDateKey } from "../../utils/dates";
import { newId } from "../../utils/ids";
import {
  DEFAULT_REMIND_DAYS,
  REMIND_OPTIONS,
  daysLeftLabel,
  daysUntil,
  formatDue,
  isReminding,
  nextStep,
} from "../../utils/goalDates";
import {
  EVERY_OPTIONS,
  START_OPTIONS,
  autoAddStatus,
  forgetAutoAdd,
  sessionText,
  newAutoAdd,
  useAutoAdd,
} from "../../utils/goalAutoAdd";
import { goalAsProject, goalChanges, isDated } from "../../utils/longGoals";
import ScheduleWizard from "./ScheduleWizard";
import { toTodayGoal } from "../../utils/projectToToday";

// long-running goals, always on the hub as a quiet reminder:
// - ongoing ("drink more water"): just the goal and when it started. no
//   deadlines, progress bars or day counts
// - with a due date ("grad school applications"): the goal, its due date and
//   its next step. its steps live on the goal; editing it (✎) also shows
//   opt-in helpers (break it down, reminders, auto add to Today, make it a
//   project). none are on until picked. "Help me schedule" asks about
//   reminders and auto add one question at a time (ScheduleWizard)
// both are the Hub's longGoals list (utils/longGoals). a project can be a
// long-term goal too (isGoal, set on the Projects page): shown the same way,
// its steps stay on the project
// body only - SortableWidget draws the card + header around this

// children: extra settings shown above Save/Cancel (a dated goal's helpers)
function GoalForm({ goal = {}, submitLabel, onSubmit, onCancel, allowKind, children }) {
  const [kind, setKind] = useState(goal.dueDate ? "dated" : "ongoing");
  const [text, setText] = useState(goal.text || "");
  // kept on the goal (not shown); new goals stamp today
  const [startedOn] = useState(goal.startedOn || localDateKey());
  const [dueDate, setDueDate] = useState(goal.dueDate || "");

  const submit = () => {
    if (!text.trim()) return;
    if (kind === "dated") {
      if (!dueDate) return;
      onSubmit({ text: text.trim(), startedOn, dueDate });
    } else {
      onSubmit({ text: text.trim(), startedOn });
    }
  };
  const keys = (e) => {
    if (e.key === "Enter") submit();
    if (e.key === "Escape") onCancel();
  };

  return (
    <div className="flex flex-col gap-2">
      {allowKind && (
        <div className="flex gap-1" role="group" aria-label="Kind of goal">
          {[
            { id: "ongoing", label: "Ongoing" },
            { id: "dated", label: "With a due date" },
          ].map((k) => (
            <button
              key={k.id}
              type="button"
              onClick={() => setKind(k.id)}
              aria-pressed={kind === k.id}
              className={`flex-1 text-xs px-2 py-1.5 rounded-lg cursor-pointer transition-colors ${
                kind === k.id
                  ? "pill font-semibold text-main"
                  : "text-soft pill-hover"
              }`}
            >
              {k.label}
            </button>
          ))}
        </div>
      )}
      <input
        className="field text-sm"
        placeholder={
          kind === "dated"
            ? "The goal, e.g. Grad school applications"
            : "The goal, e.g. Drink more water"
        }
        aria-label="Goal"
        value={text}
        autoFocus
        onChange={(e) => setText(e.target.value)}
        onKeyDown={keys}
      />
      {kind === "dated" && (
        <label className="text-xs text-soft flex items-center gap-2">
          Due
          <input
            type="date"
            min={localDateKey()}
            className="field px-2 py-1 text-sm cursor-pointer"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
        </label>
      )}
      {children}
      <div className="flex gap-2 self-end">
        <button
          type="button"
          onClick={onCancel}
          className="text-sm text-soft pill-hover rounded px-3 py-1.5 cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={submit}
          disabled={!text.trim() || (kind === "dated" && !dueDate)}
          className="button px-3 py-1.5 rounded text-sm cursor-pointer disabled:opacity-50 disabled:cursor-default"
        >
          {submitLabel}
        </button>
      </div>
    </div>
  );
}

// one opt-in helper in a dated goal's edit view: a single line (icon, name, switch or
// link). off, it says what it would do; on, `children` says what it does
function Helper({ icon, title, hint, control, children }) {
  return (
    <div className="flex items-start gap-2.5">
      <span aria-hidden="true" className="text-sm leading-5 w-5 text-center shrink-0">
        {icon}
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-sm text-main leading-5">{title}</span>
        <span className="block text-xs text-faint mt-0.5">{children || hint}</span>
      </span>
      {control}
    </div>
  );
}

// a dropdown that reads as part of a sentence
function InlineSelect({ label, value, options, onChange }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="field px-1.5 py-0.5 text-xs cursor-pointer"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const EVERY_SELECT = EVERY_OPTIONS.map((o) => ({ value: String(o.id), label: lower(o.label) }));
const START_SELECT = START_OPTIONS.map((o) => ({ value: o.days == null ? "" : String(o.days), label: lower(o.label) }));
const MODE_SELECT = [
  { value: "step", label: "the next step" },
  { value: "session", label: "a work session" },
];

// "Adds the next step every day, starting 2 weeks before."
function autoAddSummary(auto, project) {
  const what =
    auto.mode === "session"
      ? `"${sessionText(auto, project)}"${auto.minutes ? ` (${auto.minutes} min)` : ""}`
      : "the next step";
  const every = EVERY_SELECT.find((o) => o.value === String(auto.every))?.label;
  const start = START_SELECT.find((o) => o.value === (auto.startDays == null ? "" : String(auto.startDays)))?.label;
  return `Adds ${what} ${every}, starting ${start}.`;
}

// auto add, on: a one-sentence summary, and "Change" opens the same sentence
// with its parts as dropdowns. editing the session's text or minutes also
// updates one still waiting in Today
function AutoAddDetails({ project, tasks, setTasks, auto, setAuto }) {
  const [editing, setEditing] = useState(false);
  const patch = (changes) => setAuto({ ...auto, ...changes });
  const session = auto.mode === "session";
  const patchSession = (changes) => {
    const next = { ...auto, ...changes };
    setAuto(next);
    if (!auto.todayId || !setTasks) return;
    setTasks(
      tasks.map((t) =>
        t.id === auto.todayId && !t.done
          ? { ...t, text: sessionText(next, project), workMinutes: next.minutes || null }
          : t,
      ),
    );
  };
  const linkCls = "underline hover:text-main cursor-pointer";

  if (!editing) {
    return (
      <>
        {autoAddSummary(auto, project)}{" "}
        <button type="button" onClick={() => setEditing(true)} className={linkCls}>
          Change
        </button>
        <span className="block mt-0.5">
          {autoAddStatus(auto, project, tasks, localDateKey())}
        </span>
      </>
    );
  }

  return (
    <span className="flex flex-col gap-1.5 mt-1 text-soft">
      <span className="flex items-center gap-1.5 flex-wrap">
        Add
        <InlineSelect
          label="What to add"
          value={session ? "session" : "step"}
          options={MODE_SELECT}
          onChange={(mode) => patch({ mode })}
        />
        <InlineSelect
          label="How often"
          value={String(auto.every)}
          options={EVERY_SELECT}
          onChange={(v) => patch({ every: Number(v) })}
        />
        starting
        <InlineSelect
          label="Starting"
          value={auto.startDays == null ? "" : String(auto.startDays)}
          options={START_SELECT}
          onChange={(v) => patch({ startDays: v === "" ? null : Number(v) })}
        />
      </span>
      {session && (
        <span className="flex items-center gap-1.5 flex-wrap">
          called
          <input
            className="field px-1.5 py-0.5 text-xs flex-1 min-w-32"
            placeholder={`Work on ${project.name}`}
            aria-label="Session task"
            maxLength={200}
            value={auto.text || ""}
            onChange={(e) => patchSession({ text: e.target.value })}
          />
          for
          <input
            type="number"
            min={1}
            max={480}
            step={5}
            className="field px-1.5 py-0.5 text-xs w-14"
            aria-label="Minutes"
            value={auto.minutes ?? ""}
            onChange={(e) =>
              patchSession({
                minutes:
                  e.target.value === ""
                    ? null
                    : Math.min(480, Math.max(1, Number(e.target.value))),
              })
            }
          />
          min
        </span>
      )}
      <button
        type="button"
        onClick={() => setEditing(false)}
        className={`${linkCls} self-start`}
      >
        Done
      </button>
    </span>
  );
}

// a goal's own steps: tick, remove, add. ticking one that's in Today ticks
// its copy there too (the copy ticking the step is App's syncGoalSteps)
function StepsEditor({ steps, onChange, tasks, setTasks }) {
  const [text, setText] = useState("");
  const add = () => {
    if (!text.trim()) return;
    onChange([...steps, { id: newId(), text: text.trim(), done: false }]);
    setText("");
  };
  const toggle = (step) => {
    const done = !step.done;
    onChange(steps.map((s) => (s.id === step.id ? { ...s, done } : s)));
    if (step.todayId && setTasks && tasks.some((t) => t.id === step.todayId))
      setTasks(
        tasks.map((t) =>
          t.id !== step.todayId
            ? t
            : done
              ? { ...t, done: true, completedAt: t.completedAt || new Date().toISOString(), log: [] }
              : { ...t, done: false, completedAt: undefined, log: [] },
        ),
      );
  };
  return (
    <span className="flex flex-col gap-1 mt-1 text-soft">
      {steps.map((s) => (
        <span key={s.id} className="group/step flex items-center gap-2">
          <input
            type="checkbox"
            checked={!!s.done}
            onChange={() => toggle(s)}
            aria-label={`Done: ${s.text}`}
            className="cursor-pointer"
          />
          <span className={`flex-1 min-w-0 truncate text-sm ${s.done ? "line-through text-faint" : "text-main"}`}>
            {s.text}
          </span>
          <button
            type="button"
            onClick={() => onChange(steps.filter((x) => x.id !== s.id))}
            aria-label={`Remove ${s.text}`}
            className="px-1 opacity-0 group-hover/step:opacity-100 focus:opacity-100 pointer-coarse:opacity-100 hover:text-main cursor-pointer"
          >
            ×
          </button>
        </span>
      ))}
      <input
        className="field px-1.5 py-0.5 text-xs"
        placeholder={steps.length ? "Add another step…" : "First small step…"}
        aria-label="Add a step"
        maxLength={200}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && add()}
      />
    </span>
  );
}

const pillBtn =
  "text-xs pill-hover rounded-full px-2 py-0.5 text-soft hover:text-main cursor-pointer shrink-0";

function GoalHelpers({
  project,
  isProject,
  tasks,
  setTasks,
  auto,
  setAuto,
  onPatch,
  onMakeProject,
}) {
  const remindOn = project.remindDays != null;
  const [stepsOpen, setStepsOpen] = useState(false);
  const steps = project.tasks;
  const doneCount = steps.filter((s) => s.done).length;
  return (
    <div className="mt-2.5 pt-2.5 border-t border-(--field-border-lite) flex flex-col gap-2.5">
      <Helper
        icon="🪜"
        title="Break it down"
        hint="Split it into small steps."
        control={
          isProject ? (
            <Link to={`/projects?id=${project.id}`} className={pillBtn}>
              Open ↗
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setStepsOpen((o) => !o)}
              aria-expanded={stepsOpen}
              className={pillBtn}
            >
              {stepsOpen ? "Done" : steps.length ? "Edit" : "Add steps"}
            </button>
          )
        }
      >
        {stepsOpen ? (
          <StepsEditor
            steps={steps}
            onChange={(next) => onPatch({ tasks: next })}
            tasks={tasks}
            setTasks={setTasks}
          />
        ) : (
          steps.length > 0 &&
          `${steps.length} step${steps.length === 1 ? "" : "s"}, ${doneCount} done.`
        )}
      </Helper>
      <Helper
        icon="🔔"
        title="Remind me"
        hint="A gentle nudge before it's due."
        control={
          <Toggle
            on={remindOn}
            onToggle={() =>
              onPatch({ remindDays: remindOn ? null : DEFAULT_REMIND_DAYS })
            }
            aria-label="Remind me"
          />
        }
      >
        {remindOn && (
          <span className="flex items-center gap-1.5 flex-wrap">
            Nudges start
            <InlineSelect
              label="Reminders start"
              value={String(project.remindDays)}
              options={REMIND_OPTIONS.filter((o) => o.days != null).map((o) => ({
                value: String(o.days),
                label: lower(o.label),
              }))}
              onChange={(v) => onPatch({ remindDays: Number(v) })}
            />
          </span>
        )}
      </Helper>
      <Helper
        icon="➕"
        title="Auto add"
        hint="Puts work for this in Today's goals for you."
        control={
          <Toggle
            on={!!auto}
            onToggle={() => setAuto(auto ? null : newAutoAdd())}
            aria-label="Auto add"
          />
        }
      >
        {auto && (
          <AutoAddDetails
            project={project}
            tasks={tasks}
            setTasks={setTasks}
            auto={auto}
            setAuto={setAuto}
          />
        )}
      </Helper>
      {onMakeProject && (
        <Helper
          icon="📁"
          title="Make it a project"
          hint="Move it to your Projects page, steps and all."
          control={
            <button type="button" onClick={onMakeProject} className={pillBtn}>
              Move
            </button>
          }
        />
      )}
    </div>
  );
}

// a long-term goal with a due date (a Hub goal, or a project flagged isGoal,
// both in a project's shape): due date, calm countdown once reminders are on
// and their window opens, the next step (with a one-tap send to today), and
// Help me schedule. ✎ shows its helpers (steps, reminders, auto add, make it
// a project) with the rest of its edit form: editForm(helpers) for a Hub
// goal; a project gets just the helpers and Done (its name and date live on
// the Projects page)
function DatedGoal({
  project,
  isProject,
  tasks,
  setTasks,
  addToToday,
  inTodayOf,
  onPatch,
  editing,
  editForm,
  onEdit,
  onDone,
  onRemove,
  onMakeProject,
}) {
  const step = nextStep(project);
  const left = daysUntil(project.dueDate);
  const reminding = isReminding(project);
  const inToday = step && inTodayOf?.(step);
  const allDone = !step && project.tasks.length > 0;
  const [scheduling, setScheduling] = useState(false);
  const [auto, setAuto] = useAutoAdd(project.id);
  const helpersOn = [
    project.remindDays != null && "Reminders",
    auto && "Auto add",
  ].filter(Boolean);

  if (editing) {
    const helpers = (
      <GoalHelpers
        project={project}
        isProject={isProject}
        tasks={tasks}
        setTasks={setTasks}
        onMakeProject={onMakeProject}
        auto={auto}
        setAuto={setAuto}
        onPatch={onPatch}
      />
    );
    if (editForm) return editForm(helpers);
    return (
      <div className="pill rounded-md px-3 py-2 flex flex-col">
        <span className="text-sm text-main">{project.name}</span>
        {helpers}
        <button
          type="button"
          onClick={onDone}
          className="button px-3 py-1.5 rounded text-sm cursor-pointer self-end mt-2.5"
        >
          Done
        </button>
      </div>
    );
  }

  return (
    <div className="group pill rounded-md px-3 py-2 flex items-start gap-2">
      <div className="flex-1 min-w-0">
        {/* line 1: name and due date; line 2: next step and scheduling */}
        <span className="flex items-baseline gap-2 min-w-0">
          <span className="text-sm text-main truncate">{project.name}</span>
          <span className="text-xs text-faint shrink-0">
            Due {formatDue(project.dueDate)}
            {(reminding || left < 0) && ` · ${daysLeftLabel(left)}`}
            {helpersOn.length > 0 && ` · ${helpersOn.join(" · ")} on`}
          </span>
        </span>
        <span className="flex items-center gap-2 mt-1 text-sm min-w-0">
          {/* once reminders or auto add are on, ✎ is where to change them */}
          {helpersOn.length === 0 && (
            <button
              type="button"
              onClick={() => setScheduling(true)}
              aria-haspopup="dialog"
              className="text-xs pill-hover rounded-full px-2 py-0.5 text-soft hover:text-main cursor-pointer shrink-0"
            >
              🗓 Help me schedule
            </button>
          )}
          {allDone ? (
            <span className="text-soft shrink-0">All steps done 🎉</span>
          ) : step ? (
            <>
              <span className="text-soft shrink-0">Next:</span>
              <span className="text-main truncate">{step.text}</span>
              {addToToday &&
                (inToday ? (
                  <span className="text-xs text-faint shrink-0">In today ✓</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => addToToday(step)}
                    className="text-xs pill-hover rounded-full px-2 py-0.5 text-soft hover:text-main cursor-pointer shrink-0"
                  >
                    + Today
                  </button>
                ))}
            </>
          ) : null}
        </span>
        {scheduling && (
          <ScheduleWizard
            project={project}
            auto={auto}
            onCancel={() => setScheduling(false)}
            onSave={({ remindDays, auto: next }) => {
              if (remindDays !== (project.remindDays ?? null)) onPatch({ remindDays });
              setAuto(next);
              setScheduling(false);
            }}
          />
        )}
      </div>
      <span className="flex gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100 transition-opacity">
        {isProject && (
          <Link
            to={`/projects?id=${project.id}`}
            title="Open project"
            aria-label="Open project"
            className="text-soft hover:text-main px-1"
          >
            ↗
          </Link>
        )}
        <button
          type="button"
          onClick={onEdit}
          title="Edit goal"
          aria-label="Edit goal"
          className="text-soft hover:text-main cursor-pointer px-1"
        >
          ✎
        </button>
        <button
          type="button"
          onClick={onRemove}
          title={
            isProject
              ? "Remove from long-term goals (keeps the project)"
              : "Remove goal"
          }
          aria-label={isProject ? "Remove from long-term goals" : "Remove goal"}
          className="text-(--btn-bottom) cursor-pointer px-1"
        >
          ×
        </button>
      </span>
    </div>
  );
}

// the add box only shows while Customize is on, like quotes and links.
// goals: the useLongGoals() API (utils/longGoals). addFromProject(project,
// step) adds a linked Today copy of a project goal's step; inTodayOf(step)
// says whether a step is already there
export default function LongGoals({
  editMode = false,
  goals,
  projects = [],
  setProjects,
  tasks = [],
  setTasks,
  addFromProject,
  inTodayOf,
}) {
  const { items, add, remove, update } = goals;
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const ongoing = items.filter((g) => !isDated(g));
  // goals with a due date (Hub goals and projects flagged isGoal), soonest
  // first; the ones already in their reminder window lead
  const dated = [
    ...projects
      .filter((p) => p.isGoal && p.dueDate)
      .map((p) => ({ key: `p${p.id}`, project: p })),
    ...items
      .filter(isDated)
      .map((g) => ({ key: `g${g.id}`, project: goalAsProject(g), goal: g })),
  ].sort(
    (a, b) =>
      Number(isReminding(b.project)) - Number(isReminding(a.project)) ||
      a.project.dueDate.localeCompare(b.project.dueDate),
  );

  const addGoal = (goal) => {
    add(goal.dueDate ? { ...goal, steps: [] } : goal);
    setAdding(false);
  };

  const patchProject = (id, changes) =>
    setProjects?.(
      projects.map((p) => (p.id === id ? { ...p, ...changes } : p)),
    );

  // a Hub goal's step to Today: a linked copy, like a project task's
  const addGoalStep = (goal, step) => {
    const todayId = newId();
    setTasks?.([...tasks, { id: todayId, done: false, ...toTodayGoal(step) }]);
    update(goal.id, {
      steps: goal.steps.map((s) => (s.id === step.id ? { ...s, todayId } : s)),
    });
  };

  // same id, so its auto add settings and Today links carry over
  const makeProject = (goal) => {
    setProjects([
      ...projects,
      {
        id: goal.id,
        name: goal.text,
        tasks: (goal.steps || []).map((s) => ({ ...s, subtasks: [] })),
        dueDate: goal.dueDate,
        remindDays: goal.remindDays ?? null,
        isGoal: true,
      },
    ]);
    remove(goal.id);
  };

  const removeGoal = (goal) => {
    remove(goal.id);
    forgetAutoAdd(goal.id);
  };

  // helpers: a dated goal's settings, shown with its name and due date
  const editForm = (goal, helpers) => (
    <GoalForm
      key={goal.id}
      goal={goal}
      submitLabel="Save"
      onSubmit={({ text, startedOn, dueDate }) => {
        update(goal.id, { text, startedOn, ...(dueDate ? { dueDate } : {}) });
        setEditingId(null);
      }}
      onCancel={() => setEditingId(null)}
    >
      {helpers}
    </GoalForm>
  );

  return (
    <div className="flex flex-col gap-2">
      {dated.map(({ key, project, goal }) => (
        <DatedGoal
          key={key}
          project={project}
          isProject={!goal}
          tasks={tasks}
          setTasks={setTasks}
          addToToday={
            goal
              ? setTasks && ((step) => addGoalStep(goal, step))
              : addFromProject && ((step) => addFromProject(project, step))
          }
          inTodayOf={inTodayOf}
          onPatch={(changes) =>
            goal
              ? update(goal.id, goalChanges(changes))
              : patchProject(project.id, changes)
          }
          editing={editingId === key}
          editForm={goal ? (helpers) => editForm(goal, helpers) : null}
          onEdit={() => setEditingId(key)}
          onDone={() => setEditingId(null)}
          onRemove={() =>
            goal ? removeGoal(goal) : patchProject(project.id, { isGoal: false })
          }
          onMakeProject={goal && setProjects ? () => makeProject(goal) : null}
        />
      ))}
      {ongoing.map((goal) =>
        editingId === goal.id ? (
          editForm(goal)
        ) : (
          <div
            key={goal.id}
            className="group pill rounded-md px-3 py-2 flex items-start gap-2"
          >
            <span className="flex-1 min-w-0 text-sm leading-snug text-main">
              {goal.text}
            </span>
            <span className="flex gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100 transition-opacity">
              <button
                type="button"
                onClick={() => setEditingId(goal.id)}
                title="Edit goal"
                aria-label="Edit goal"
                className="text-soft hover:text-main cursor-pointer px-1"
              >
                ✎
              </button>
              <button
                type="button"
                onClick={() => remove(goal.id)}
                title="Remove goal"
                aria-label="Remove goal"
                className="text-(--btn-bottom) cursor-pointer px-1"
              >
                ×
              </button>
            </span>
          </div>
        ),
      )}

      {items.length === 0 && dated.length === 0 && !adding && (
        <p className="text-sm text-soft italic">
          Something bigger you're working toward: an ongoing habit, or a goal
          with a due date.{!editMode && " Add one with Customize."}
        </p>
      )}

      {editMode &&
        (adding ? (
          <GoalForm
            submitLabel="Add goal"
            allowKind
            onSubmit={addGoal}
            onCancel={() => setAdding(false)}
          />
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="w-full border-2 border-dashed border-(--field-border-lite) rounded-md px-3 py-2 flex items-center justify-center gap-2 text-sm text-soft hover:text-main hover:border-(--btn-base) transition-colors cursor-pointer"
          >
            + Add a long-term goal
          </button>
        ))}
    </div>
  );
}
