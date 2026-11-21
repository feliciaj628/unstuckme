import { localDateKey } from "../../utils/dates";
import {
  REMIND_OPTIONS,
  daysLeftLabel,
  daysUntil,
  formatDue,
  isReminding,
} from "../../utils/goalDates";

// a project's due date, in two parts: DueChip sits in the project header
// ("📅 Add due date", or "📅 Due Nov 20 · 3 days left") and toggles the
// panel below it, which holds the date, the reminder (Hub countdown +
// emails need a due date) and "show in long-term goals"

export function DueChip({ project, open, onToggle }) {
  const left = project.dueDate ? daysUntil(project.dueDate) : null;
  const urgent = project.dueDate && (isReminding(project) || left < 0);
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      className={`text-xs rounded-full px-2.5 py-0.5 cursor-pointer transition-colors ${
        open
          ? "pill-hover text-main"
          : "pill pill-hover text-soft hover:text-main"
      }`}
    >
      📅{" "}
      {project.dueDate ? (
        <>
          Due {formatDue(project.dueDate)}
          {urgent && (
            <span className="text-main"> · {daysLeftLabel(left)}</span>
          )}
        </>
      ) : (
        "Add due date"
      )}
    </button>
  );
}

export default function ProjectGoalBar({ project, onChange, onClose }) {
  const hasDate = !!project.dueDate;
  return (
    <div className="pill rounded-lg px-4 py-3 mb-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-soft">
      <label className="flex items-center gap-2">
        Due
        <input
          type="date"
          min={localDateKey()}
          value={project.dueDate || ""}
          autoFocus={!hasDate}
          onChange={(e) => {
            if (!e.target.value) {
              onChange({ dueDate: null, remindDays: null, isGoal: false });
              onClose();
              return;
            }
            // reminders stay off until picked, like the Hub goal helpers
            onChange({
              dueDate: e.target.value,
              remindDays: hasDate ? project.remindDays : null,
            });
          }}
          className="field px-2 py-1 text-sm cursor-pointer"
        />
      </label>
      {hasDate && (
        <>
          <label className="flex items-center gap-2">
            Remind me
            <select
              value={project.remindDays ?? ""}
              onChange={(e) =>
                onChange({
                  remindDays:
                    e.target.value === "" ? null : Number(e.target.value),
                })
              }
              className="field px-2 py-1 text-sm cursor-pointer"
            >
              {REMIND_OPTIONS.map((o) => (
                <option key={o.label} value={o.days ?? ""}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={!!project.isGoal}
              onChange={(e) => onChange({ isGoal: e.target.checked })}
            />
            Show in long-term goals
          </label>
        </>
      )}
      <span className="flex items-center gap-3 ml-auto">
        {hasDate && (
          <button
            type="button"
            onClick={() => {
              onChange({ dueDate: null, remindDays: null, isGoal: false });
              onClose();
            }}
            className="text-soft hover:text-danger cursor-pointer"
          >
            Remove date
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          className="text-soft hover:text-main font-semibold cursor-pointer"
        >
          {hasDate ? "Done" : "Cancel"}
        </button>
      </span>
    </div>
  );
}
