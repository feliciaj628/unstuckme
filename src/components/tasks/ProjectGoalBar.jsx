import { localDateKey } from "../../utils/dates";
import {
  DEFAULT_REMIND_DAYS,
  REMIND_OPTIONS,
  daysLeftLabel,
  daysUntil,
  isReminding,
} from "../../utils/goalDates";

// due date + reminder + "show on the Hub as a long-term goal", above a
// project's task list. reminders (Hub countdown + emails) need a due date
export default function ProjectGoalBar({ project, onChange }) {
  const left = project.dueDate ? daysUntil(project.dueDate) : null;

  return (
    <div className="pill rounded-lg px-4 py-3 mb-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-soft">
      <label className="flex items-center gap-2">
        Due
        <input
          type="date"
          min={localDateKey()}
          value={project.dueDate || ""}
          onChange={(e) =>
            onChange(
              e.target.value
                ? {
                    dueDate: e.target.value,
                    remindDays: project.dueDate ? project.remindDays : DEFAULT_REMIND_DAYS,
                  }
                : { dueDate: null, remindDays: null, isGoal: false },
            )
          }
          className="field px-2 py-1 text-sm cursor-pointer"
        />
      </label>
      {project.dueDate && (
        <>
          <label className="flex items-center gap-2">
            Remind me
            <select
              value={project.remindDays ?? ""}
              onChange={(e) =>
                onChange({
                  remindDays: e.target.value === "" ? null : Number(e.target.value),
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
          {(isReminding(project) || left < 0) && (
            <span className="text-main">{daysLeftLabel(left)}</span>
          )}
        </>
      )}
    </div>
  );
}
