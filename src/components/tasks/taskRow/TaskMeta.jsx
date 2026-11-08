import { formatMinutes } from "../../../utils/taskLog";
import { PRIORITY_EMOJIS } from "../../../utils/TaskConstants";
import { useCategories } from "../../../providers/categories";
import { daysUntil, formatDue } from "../../../utils/goalDates";
import { deferredLabel } from "./deferredLabel";
import { DiffDots } from "./icons";

// a project task's due date: "Due today", "Due tomorrow", "Due Nov 9", or
// "Overdue · Nov 3" once it's passed
function dueLabel(due) {
  const left = daysUntil(due);
  if (left < 0) return `Overdue · ${formatDue(due)}`;
  if (left === 0) return "Due today";
  if (left === 1) return "Due tomorrow";
  return `Due ${formatDue(due)}`;
}

// quiet meta line + optional subtitle under the task name.
// labeled bits: difficulty dots · due date · priority emoji+word · time ·
// category emoji+name
export default function TaskMeta({
  task,
  rounds,
  worked,
  expanded,
  quietMeta,
  hiddenField,
}) {
  const { emojiFor } = useCategories();
  const subtitle = task.description?.split("\n")[0];
  const metaBits = [
    task.started && !task.done ? "started" : null,
    task.deferredUntil && !task.done ? deferredLabel(task.deferredUntil) : null,
    // estimates are a note on how long finishing should take
    task.timeEstimate ? `~${task.timeEstimate.replace(/^~\s*/, "")}` : null,
    rounds.length > 1 ? `×${rounds.length}` : null,
    worked ? `${formatMinutes(worked)} worked` : null,
  ].filter(Boolean);
  const categoryBit =
    task.category && hiddenField !== "category"
      ? `${emojiFor(task.category)} ${task.category}`.trim()
      : null;
  const priorityBit =
    task.priority && hiddenField !== "priority"
      ? `${PRIORITY_EMOJIS[task.priority] || ""} ${task.priority} priority`
      : null;
  const showDifficulty = task.difficulty && hiddenField !== "difficulty";
  const dueBit = task.due && !task.done ? dueLabel(task.due) : null;
  const overdue = dueBit && daysUntil(task.due) < 0;
  const hasMeta =
    metaBits.length > 0 ||
    priorityBit ||
    categoryBit ||
    showDifficulty ||
    dueBit;
  if (!(quietMeta ? !expanded && subtitle : hasMeta || (!expanded && subtitle)))
    return null;
  return (
    <div className="pl-9 flex flex-col">
      {!quietMeta && hasMeta && (
        <span className="text-xs text-faint flex items-center gap-2">
          {showDifficulty && (
            <span
              className="inline-flex items-center gap-1"
              title={`Difficulty: ${task.difficulty}`}
            >
              <DiffDots level={task.difficulty} />
            </span>
          )}
          {dueBit && (
            <span
              className={overdue ? "text-danger font-semibold" : "text-soft"}
            >
              {dueBit}
            </span>
          )}
          {[priorityBit, ...metaBits, categoryBit].filter(Boolean).join(" · ")}
        </span>
      )}
      {!expanded && subtitle && (
        <span className="text-xs text-faint italic truncate max-w-md">
          {subtitle}
        </span>
      )}
    </div>
  );
}
