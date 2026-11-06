import { useState } from "react";
import { Link } from "react-router-dom";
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

// two kinds of long-running goal, always on the hub as a quiet reminder:
// - ongoing ("drink more water"): just the goal and when it
//   started. no deadlines, progress bars or day counts. a localStorage list
//   ("longGoals") owned by the Hub, which also feeds its daily nudge line
// - with a due date ("grad school applications"): a project flagged isGoal,
//   so its steps live on the Projects page. this card only shows the next
//   step, and the reminder window decides when the countdown appears
// body only - SortableWidget draws the card + header around this

function GoalForm({ goal = {}, submitLabel, onSubmit, onCancel, allowKind }) {
  const [kind, setKind] = useState("ongoing");
  const [text, setText] = useState(goal.text || "");
  // kept on the goal (not shown); new goals stamp today
  const [startedOn] = useState(goal.startedOn || localDateKey());
  const [dueDate, setDueDate] = useState("");
  const [remindDays, setRemindDays] = useState(DEFAULT_REMIND_DAYS);

  const submit = () => {
    if (!text.trim()) return;
    if (kind === "dated") {
      if (!dueDate) return;
      onSubmit({ kind, name: text.trim(), dueDate, remindDays });
    } else {
      onSubmit({ kind, text: text.trim(), startedOn });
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
      {kind === "dated" ? (
        <>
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
          <label className="text-xs text-soft flex items-center gap-2">
            Remind me
            <select
              className="field px-2 py-1 text-sm cursor-pointer"
              value={remindDays ?? ""}
              onChange={(e) =>
                setRemindDays(
                  e.target.value === "" ? null : Number(e.target.value),
                )
              }
            >
              {REMIND_OPTIONS.map((o) => (
                <option key={o.label} value={o.days ?? ""}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <p className="text-xs text-faint">
            It becomes a project, so you can break it into steps there.
          </p>
        </>
      ) : null}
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

// a project goal: due date, calm countdown once its reminder window opens,
// and only the next step (with a one-tap send to today)
function DatedGoal({ project, addToToday, inTodayOf, onUnlink }) {
  const step = nextStep(project);
  const left = daysUntil(project.dueDate);
  const reminding = isReminding(project);
  const inToday = step && inTodayOf?.(step);
  const allDone = !step && project.tasks.length > 0;

  return (
    <div className="group pill rounded-md px-3 py-2 flex items-start gap-2">
      <span className="flex-1 min-w-0">
        <span className="block text-sm text-main">{project.name}</span>
        <span className="block text-xs text-faint mt-0.5">
          Due {formatDue(project.dueDate)}
          {(reminding || left < 0) && ` · ${daysLeftLabel(left)}`}
        </span>
        {allDone ? (
          <span className="block text-sm text-soft mt-1">
            All steps done 🎉
          </span>
        ) : step ? (
          <span className="flex items-center gap-2 mt-1.5 text-sm">
            <span className="text-soft shrink-0">Next:</span>
            <span className="text-main truncate">{step.text}</span>
            {addToToday &&
              (inToday ? (
                <span className="text-xs text-faint shrink-0">In today ✓</span>
              ) : (
                <button
                  type="button"
                  onClick={() => addToToday(project, step)}
                  className="text-xs pill-hover rounded-full px-2 py-0.5 text-soft hover:text-main cursor-pointer shrink-0"
                >
                  + Today
                </button>
              ))}
          </span>
        ) : (
          <span className="block text-sm text-soft mt-1">
            No steps yet.{" "}
            <Link
              to={`/projects?id=${project.id}`}
              className="underline hover:text-main"
            >
              Break it down
            </Link>
          </span>
        )}
      </span>
      <span className="flex gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100 transition-opacity">
        <Link
          to={`/projects?id=${project.id}`}
          title="Open project"
          aria-label="Open project"
          className="text-soft hover:text-main px-1"
        >
          ↗
        </Link>
        <button
          type="button"
          onClick={onUnlink}
          title="Remove from long-term goals (keeps the project)"
          aria-label="Remove from long-term goals"
          className="text-(--btn-bottom) cursor-pointer px-1"
        >
          ×
        </button>
      </span>
    </div>
  );
}

// the add box only shows while Customize is on, like quotes and links.
// ongoing: the useLocalList("longGoals") API, shared with the Hub's nudge.
// addToToday(project, step) adds a linked copy of a goal's next step;
// inTodayOf(step) says whether it's already there
export default function LongGoals({
  editMode = false,
  ongoing,
  projects = [],
  setProjects,
  addToToday,
  inTodayOf,
}) {
  const { items, add, remove, update } = ongoing;
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // soonest first; the ones already in their reminder window lead
  const dated = projects
    .filter((p) => p.isGoal && p.dueDate)
    .sort(
      (a, b) =>
        Number(isReminding(b)) - Number(isReminding(a)) ||
        a.dueDate.localeCompare(b.dueDate),
    );

  const addGoal = ({ kind, ...goal }) => {
    if (kind === "dated") {
      setProjects?.([
        ...projects,
        { id: newId(), tasks: [], isGoal: true, ...goal },
      ]);
    } else {
      add(goal);
    }
    setAdding(false);
  };

  const unlink = (id) =>
    setProjects?.(
      projects.map((p) => (p.id === id ? { ...p, isGoal: false } : p)),
    );

  return (
    <div className="flex flex-col gap-2">
      {dated.map((p) => (
        <DatedGoal
          key={p.id}
          project={p}
          addToToday={addToToday}
          inTodayOf={inTodayOf}
          onUnlink={() => unlink(p.id)}
        />
      ))}
      {items.map((goal) =>
        editingId === goal.id ? (
          <GoalForm
            key={goal.id}
            goal={goal}
            submitLabel="Save"
            onSubmit={({ text, startedOn }) => {
              update(goal.id, { text, startedOn });
              setEditingId(null);
            }}
            onCancel={() => setEditingId(null)}
          />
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
            allowKind={!!setProjects}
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
