import TaskRow, { SortableTaskList } from "./TaskRow";
import Chevron from "../ui/Chevron";
import {
  DIFFICULTIES,
  PRIORITIES,
  PRIORITY_EMOJIS,
} from "../../utils/TaskConstants";
import { useCategories } from "../../providers/categories";
import { useCalm, calmFlag } from "../../providers/calm";

// grouping key per mode: ordered list + label + emoji + fallback bucket
function groupConfig(groupBy, categories, emojiFor) {
  switch (groupBy) {
    case "priority":
      return {
        order: [...PRIORITIES].reverse(), // High first
        keyOf: (t) => t.priority,
        emoji: (k) => PRIORITY_EMOJIS[k],
        other: "No priority",
      };
    case "difficulty":
      return {
        order: DIFFICULTIES,
        keyOf: (t) => t.difficulty,
        emoji: () => "▪",
        other: "No difficulty",
      };
    default:
      return {
        order: categories,
        keyOf: (t) => t.category,
        emoji: emojiFor,
        other: "Uncategorized",
      };
  }
}

// groupBy="none": plain list (e.g. Completed); otherwise grouped by the field.
// onReorder(list): rows get drag grips; each group reorders on its own and
// gets back that group's rows in their new order
export default function CategorySection({
  tasks,
  groupBy = "category",
  layout = "stacked",
  collapsedCategories = {},
  toggleCategory = () => {},
  pendingConfirmID,
  requestComplete,
  confirmComplete,
  cancelComplete,
  removeTask,
  updateTask,
  focusId,
  setFocus,
  onUncomplete,
  nameClass,
  onReorder,
}) {
  const { categories, emojiFor } = useCategories();
  const calm = useCalm();
  const hideNumbers = calmFlag(calm, "hideNumbers");
  const rowProps = {
    pendingConfirmID,
    requestComplete,
    confirmComplete,
    cancelComplete,
    removeTask,
    updateTask,
    focusId,
    setFocus,
    onUncomplete,
    nameClass,
  };

  const hiddenField = groupBy === "none" ? undefined : groupBy;
  const renderRows = (list) =>
    onReorder ? (
      <SortableTaskList
        tasks={list}
        onReorder={onReorder}
        hiddenField={hiddenField}
        {...rowProps}
      />
    ) : (
      list.map((task) => (
        <TaskRow key={task.id} task={task} hiddenField={hiddenField} {...rowProps} />
      ))
    );
  if (groupBy === "none") {
    return <div className="flex flex-col gap-1.5">{renderRows(tasks)}</div>;
  }

  const cfg = groupConfig(groupBy, categories, emojiFor);
  const knownKeys = new Set(cfg.order);

  const groups = cfg.order
    .map((key) => ({
      key,
      tasks: tasks.filter((t) => cfg.keyOf(t) === key),
    }))
    .filter((group) => group.tasks.length > 0);

  const others = tasks.filter((t) => !knownKeys.has(cfg.keyOf(t)));
  if (others.length > 0) {
    groups.push({ key: cfg.other, tasks: others });
  }

  const collapseKey = (key) => `${groupBy}-${key}`;

  const groupHeader = (group) => (
    <button
      type="button"
      onClick={() => toggleCategory(collapseKey(group.key))}
      className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-faint mb-1.5 cursor-pointer"
    >
      <Chevron open={!collapsedCategories[collapseKey(group.key)]} />
      {cfg.emoji(group.key) || "🏷️"} {group.key}
      {!hideNumbers && <> · {group.tasks.length}</>}
    </button>
  );

  const renderGroup = (group) => {
    const isCollapsed = collapsedCategories[collapseKey(group.key)];
    return (
      <div key={group.key} className={layout === "columns" ? "shrink-0 w-56" : ""}>
        {groupHeader(group)}
        {!isCollapsed && (
          <div className="flex flex-col gap-1.5">
            {renderRows(group.tasks)}
          </div>
        )}
      </div>
    );
  };

  return layout === "columns" ? (
    <div className="flex gap-4 overflow-x-auto pb-2">
      {groups.map(renderGroup)}
    </div>
  ) : (
    <div className="flex flex-col gap-3">
      {groups.map(renderGroup)}
    </div>
  );
}
