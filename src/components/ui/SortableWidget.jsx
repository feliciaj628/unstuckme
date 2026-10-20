import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

export default function SortableWidget({
  id,
  title,
  actions,
  children,
  className = "",
  collapsed = false,
  onToggleCollapse = () => {},
  editMode = false,
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  return (
    <div
      ref={setNodeRef}
      // while dragging, a header copy follows the pointer (Hub's DragOverlay);
      // this card stays put as a faded placeholder showing where it'll land
      className={`card relative ${className} ${isDragging ? "opacity-40" : ""}`}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      {/* header row is part of the card: title + per-widget actions + chrome,
          so nothing needs absolute overlays or spacer hacks */}
      <div className={`px-6 pt-5 flex items-center justify-between gap-2 min-h-7 ${collapsed ? "pb-5" : ""}`}>
        {collapsed ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="flex-1 min-w-0 flex items-center gap-3 text-left cursor-pointer"
            title="Expand section"
          >
            <span className="font-bold text-lg text-main truncate">
              {title}
            </span>
            <span className="text-xs text-faint shrink-0">tap to expand</span>
          </button>
        ) : (
          <h2 className="font-bold text-lg text-main truncate">{title}</h2>
        )}
        <div className="flex items-center gap-1.5 shrink-0">
          {actions}
          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? "Expand section" : "Collapse section"}
            aria-label={collapsed ? "Expand section" : "Collapse section"}
            className="w-8 h-8 -my-1.5 flex items-center justify-center rounded-md text-faint hover:text-soft hover:pill cursor-pointer"
          >
            <svg
              viewBox="0 0 16 10"
              className="w-3.5 h-2.5 transition-transform duration-300"
              style={{ transform: collapsed ? "rotate(0deg)" : "rotate(180deg)" }}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="M2 7l6-5 6 5" />
            </svg>
          </button>
          {editMode && (
            <button
              {...attributes}
              {...listeners}
              type="button"
              onClick={(e) => e.stopPropagation()}
              title="Drag to reorder"
              aria-label="Drag to reorder"
              className="w-8 h-8 -my-1.5 flex items-center justify-center rounded-md cursor-grab active:cursor-grabbing text-faint hover:text-soft hover:pill touch-none"
            >
              <svg viewBox="0 0 10 16" className="w-3 h-4" fill="currentColor">
                <circle cx="2" cy="2" r="1.5" />
                <circle cx="8" cy="2" r="1.5" />
                <circle cx="2" cy="8" r="1.5" />
                <circle cx="8" cy="8" r="1.5" />
                <circle cx="2" cy="14" r="1.5" />
                <circle cx="8" cy="14" r="1.5" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* body morphs 1fr→0fr on collapse; overflow-hidden track lets it
          actually shrink, opacity fades so content doesn't flash */}
      <div
        className={`grid transition-[grid-template-rows] duration-300 ease-in-out ${
          collapsed ? "grid-rows-[0fr]" : "grid-rows-[1fr]"
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <div
            className={`px-6 pb-6 pt-3 transition-opacity duration-200 ${
              collapsed ? "opacity-0" : "opacity-100"
            }`}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
