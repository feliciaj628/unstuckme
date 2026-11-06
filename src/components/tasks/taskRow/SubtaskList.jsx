import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import RowMenu from "./RowMenu";
import { DiffDots, GripIcon } from "./icons";

// one subtask line; the grip appears on hover like the task grip
function SortableSubtask({ sub, onToggle, updateSubtask, removeSubtask, onPromote, sendToToday }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: sub.id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`group/sub relative flex items-center gap-2 text-sm rounded ${
        isDragging ? "z-10 pill shadow-sm" : ""
      }`}
    >
      <button
        {...attributes}
        {...listeners}
        type="button"
        title="Drag to reorder"
        aria-label="Drag to reorder subtask"
        className="absolute -left-5 cursor-grab active:cursor-grabbing text-faint hover:text-soft touch-none opacity-0 group-hover/sub:opacity-100 focus:opacity-100 pointer-coarse:opacity-100 transition-opacity"
      >
        <GripIcon />
      </button>
      <input
        type="checkbox"
        aria-label={`Mark "${sub.text}" ${sub.done ? "not done" : "done"}`}
        checked={sub.done}
        onChange={() => onToggle(sub.id)}
        className="cursor-pointer w-4 h-4 shrink-0 accent-(--btn-bottom)"
      />
      <span className={sub.done ? "line-through text-soft flex-1" : "flex-1"}>
        {sub.text}
      </span>
      <span className="text-xs text-faint shrink-0 flex items-center gap-1.5">
        {sub.difficulty && (
          <span title={`Difficulty: ${sub.difficulty}`}>
            <DiffDots level={sub.difficulty} />
          </span>
        )}
        {[sub.timeEstimate].filter(Boolean).join(" · ")}
      </span>
      <RowMenu
        task={sub}
        updateTask={updateSubtask}
        removeTask={removeSubtask}
        onPromote={onPromote}
        sendToToday={sendToToday}
      />
    </div>
  );
}

// own DndContext: subtask drags stay inside this task and never reach the
// Hub's board-level context (widget reordering)
export default function SubtaskList({ subtasks, onReorder, ...rowProps }) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const onDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    const from = subtasks.findIndex((s) => s.id === active.id);
    const to = subtasks.findIndex((s) => s.id === over.id);
    if (from !== -1 && to !== -1) onReorder(arrayMove(subtasks, from, to));
  };
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={subtasks.map((s) => s.id)} strategy={verticalListSortingStrategy}>
        {subtasks.map((sub) => (
          <SortableSubtask key={sub.id} sub={sub} {...rowProps} />
        ))}
      </SortableContext>
    </DndContext>
  );
}
