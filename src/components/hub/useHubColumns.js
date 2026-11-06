import { useRef, useState } from "react";
import {
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  closestCenter,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates, arrayMove } from "@dnd-kit/sortable";
import {
  BOARD_KEYS,
  COLUMN_DROP,
  LAYOUT_COLUMNS,
  MOVABLE,
} from "../../utils/hubLayout";

// may this widget change columns? two columns: only MOVABLE ones (main is
// the doing column, side the glance one); three columns: all of them
const canMove = (layout, id) =>
  layout === "three" || (layout === "two" && MOVABLE.includes(id));

// widgets: nearest card in the allowed column. closestCenter always has a
// target, unlike pointerWithin, which reports none while the pointer crosses
// the gaps between cards; dnd-kit drops every sort transform when there's no
// target, so cards snapped back and forth
const collisionFor = (layout) => (args) => {
  const { active, droppableContainers, droppableRects, pointerCoordinates } =
    args;
  const colOf = (c) => c.data.current?.sortable?.containerId;
  const ownCol = active.data.current?.sortable?.containerId;
  // stays in its own column: reorders freely within that list
  if (!canMove(layout, active.id) || !pointerCoordinates) {
    return closestCenter({
      ...args,
      droppableContainers: droppableContainers.filter(
        (c) => colOf(c) === ownCol,
      ),
    });
  }
  // movable: the column under the pointer (nearest box, so it also works
  // when the columns stack on phones), then the card in it nearest the
  // pointer vertically. the dragged card's own center is no use here: it's
  // as wide as the column it came from
  const { x, y } = pointerCoordinates;
  const dist = (col) => {
    const r = droppableRects.get(COLUMN_DROP[col]);
    if (!r) return Infinity;
    const dx = Math.max(r.left - x, 0, x - r.right);
    const dy = Math.max(r.top - y, 0, y - r.bottom);
    return Math.hypot(dx, dy);
  };
  const col = LAYOUT_COLUMNS[layout].reduce((best, c) =>
    dist(c) < dist(best) ? c : best,
  );
  const cards = droppableContainers.filter((c) => colOf(c) === col);
  if (cards.length === 0) {
    const own = droppableContainers.find((c) => c.id === COLUMN_DROP[col]);
    return own
      ? [{ id: own.id, data: { droppableContainer: own, value: 0 } }]
      : [];
  }
  return cards
    .map((c) => {
      const r = droppableRects.get(c.id);
      const value = r ? Math.abs(y - (r.top + r.height / 2)) : Infinity;
      return { id: c.id, data: { droppableContainer: c, value } };
    })
    .sort((a, b) => a.data.value - b.data.value);
};

// which of the layout's columns holds this widget (or is this column's drop
// zone)
const columnOf = (o, id, layout) =>
  LAYOUT_COLUMNS[layout]?.find(
    (col) => id === COLUMN_DROP[col] || o[col].includes(id),
  ) ?? null;

// DndContext props for the Hub columns, plus the widget being dragged
export function useHubColumns({ order, setOrder, layout }) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  // the layout before a drag, restored if it's cancelled (Esc) after
  // onDragOver already moved a widget across
  const orderBeforeDrag = useRef(null);
  // widget being dragged: drawn in a DragOverlay that follows the pointer at
  // its original size. without it a widget moved across columns re-sizes to
  // the new column but stays anchored to its old left edge, off the pointer
  const [draggingWidget, setDraggingWidget] = useState(null);
  const onDragStart = ({ active }) => {
    orderBeforeDrag.current = order;
    if (BOARD_KEYS.includes(active.id)) setDraggingWidget(active.id);
  };
  const onDragCancel = () => {
    setDraggingWidget(null);
    if (orderBeforeDrag.current) setOrder(orderBeforeDrag.current);
  };

  // a movable widget joins another column while it's still being dragged,
  // so that column makes room and the card never snaps back to its origin
  const onDragOver = ({ active, over }) => {
    if (!over || !canMove(layout, active.id)) return;
    setOrder((prev) => {
      const from = columnOf(prev, active.id, layout);
      const to = columnOf(prev, over.id, layout);
      if (!from || !to || from === to) return prev;
      const target = prev[to];
      const at = target.includes(over.id)
        ? target.indexOf(over.id)
        : target.length;
      return {
        ...prev,
        [from]: prev[from].filter((k) => k !== active.id),
        [to]: [...target.slice(0, at), active.id, ...target.slice(at)],
      };
    });
  };

  const onDragEnd = ({ active, over }) => {
    orderBeforeDrag.current = null;
    setDraggingWidget(null);
    if (!over || active.id === over.id) return;
    if (!BOARD_KEYS.includes(active.id)) return;
    // column changes already happened in onDragOver; this only reorders
    setOrder((prev) => {
      const col =
        layout === "single" ? "single" : columnOf(prev, active.id, layout);
      if (!col) return prev;
      const list = prev[col];
      const a = list.indexOf(active.id);
      const b = list.indexOf(over.id);
      if (b === -1) return prev;
      return { ...prev, [col]: arrayMove(list, a, b) };
    });
  };

  return {
    draggingWidget,
    dndProps: {
      sensors,
      collisionDetection: collisionFor(layout),
      onDragStart,
      onDragOver,
      onDragEnd,
      onDragCancel,
    },
  };
}
