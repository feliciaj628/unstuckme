import { DndContext, DragOverlay, useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { COLUMN_DROP, LABELS, LAYOUT_COLUMNS } from "../../utils/hubLayout";
import { useHubColumns } from "./useHubColumns";

function Column({ id, gap, children }) {
  const { setNodeRef } = useDroppable({ id: COLUMN_DROP[id] });
  return (
    <div ref={setNodeRef} className={`flex flex-col ${gap} min-w-0 min-h-24`}>
      {children}
    </div>
  );
}

// "saved for you" widgets (and reminders): with "none" spacing, next to each
// other in a column they share one card as sections instead of a card each
// (in Customize too; each section keeps its own drag handle). with a gap,
// each stays its own card so the spacing applies between them too
const GROUPABLE = ["reminders", "strategies", "challenges", "links"];

// split a column's keys into runs: when grouping, a run of 2+ adjacent
// groupable keys becomes one group; everything else stays a single widget
function runsOf(keys, group) {
  const runs = [];
  for (const key of keys) {
    const groupable = group && GROUPABLE.includes(key);
    const last = runs.at(-1);
    if (groupable && last?.grouped) last.keys.push(key);
    else runs.push({ grouped: groupable, keys: [key] });
  }
  return runs;
}

// the Hub's widget cards in one, two or three sortable columns.
// renderWidget(key, { grouped }) draws one widget. spacing: a
// SPACING_OPTIONS entry (gap between cards, and above the first row).
// underStrip: the stats bar is shown right above
function HubBoard({
  order,
  setOrder,
  layout,
  widgets,
  widthCls,
  spacing,
  underStrip = false,
  renderWidget,
}) {
  const { gap, joined } = spacing;
  // "none" spacing: the cards merge into one block (see .hub-joined in
  // App.css); columns stretch so the block's bottom edge lines up. with the
  // stats bar shown, the block also joins onto it (no gap, .hub-under-strip)
  const top = joined && underStrip ? "hub-under-strip" : spacing.top;
  const joinCls = joined ? "hub-joined items-stretch" : "items-start";
  const { draggingWidget, dndProps } = useHubColumns({
    order,
    setOrder,
    layout,
  });

  const visible = (col) => order[col].filter((key) => widgets[key]);
  // columns stack on narrow screens. two: a wide doing column + a glance
  // column; three: a wider middle between two side columns
  const gridCls =
    layout === "three"
      ? "lg:grid-cols-[1fr_1.6fr_1fr]"
      : "lg:grid-cols-[2fr_1fr]";

  const renderColumn = (keys) =>
    runsOf(keys, joined).map((run) =>
      run.grouped && run.keys.length > 1 ? (
        <div
          key={run.keys.join("+")}
          className="card hub-card divide-y divide-(--card-border)"
        >
          {run.keys.map((key) => renderWidget(key, { grouped: true }))}
        </div>
      ) : (
        renderWidget(run.keys[0])
      ),
    );

  return (
    <DndContext {...dndProps}>
      {layout === "single" ? (
        <div
          className={`flex flex-col ${gap} ${joined ? "hub-joined" : ""} mx-auto ${widthCls} px-4 ${top}`}
        >
          <SortableContext
            id="single"
            items={visible("single")}
            strategy={verticalListSortingStrategy}
          >
            {renderColumn(visible("single"))}
          </SortableContext>
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 ${gridCls} ${joinCls} ${gap} mx-auto ${widthCls} px-4 ${top}`}
        >
          {LAYOUT_COLUMNS[layout].map((col) => (
            <Column key={col} id={col} gap={gap}>
              <SortableContext
                id={col}
                items={visible(col)}
                strategy={verticalListSortingStrategy}
              >
                {renderColumn(visible(col))}
              </SortableContext>
            </Column>
          ))}
        </div>
      )}
      <DragOverlay>
        {draggingWidget && (
          // a static copy of the header: the live card stays in place as
          // the drop placeholder, and its body (forms, popovers) shouldn't
          // render twice
          <div className="card shadow-xl px-6 py-5 flex items-center justify-between gap-2 cursor-grabbing">
            <h2 className="font-semibold text-xs text-soft uppercase tracking-wide truncate">
              {LABELS[draggingWidget]}
            </h2>
            <span className="text-faint" aria-hidden="true">
              ⠿
            </span>
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}

export default HubBoard;
