import { useState } from "react";
import Chevron from "../ui/Chevron";
import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import Popover from "../ui/Popover";
import { SortableTaskRow } from "./TaskRow";
import { groupId } from "../../utils/projectSections";

// one group of open tasks, sortable within and droppable as a whole, so a
// task dragged from another section can land in it, even when it's empty.
// an empty group takes up room only while a task is being dragged
// (dragging), as a dashed drop zone labelled with emptyLabel
export function TaskGroup({ id, tasks, rowProps, dragging, emptyLabel }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  const empty = tasks.length === 0;
  return (
    <SortableContext
      id={id}
      items={tasks.map((t) => t.id)}
      strategy={verticalListSortingStrategy}
    >
      <div
        ref={setNodeRef}
        className={`flex flex-col gap-1.5 rounded-lg transition-colors ${
          empty && dragging
            ? `min-h-9 border border-dashed items-center justify-center text-xs text-faint ${
                isOver
                  ? "border-(--btn-bottom) pill"
                  : "border-(--field-border)"
              }`
            : ""
        }`}
      >
        {tasks.map((task) => (
          <SortableTaskRow key={task.id} task={task} {...rowProps} />
        ))}
        {empty && dragging && emptyLabel}
      </div>
    </SortableContext>
  );
}

// one of a project's own sections (utils/projectSections): a heading with
// its open tasks and a quiet "+ Add task". tasks drag within it or across to
// other sections. the heading's ⋯ renames or deletes it; deleting moves its
// tasks back to "no section", nothing is lost. onRename(newName) returns
// false when the name is empty or taken
export default function ProjectSection({
  name,
  tasks,
  rowProps,
  onAdd,
  onRename,
  onDelete,
  // a task is being dragged: an empty (or folded) section shows its drop
  // zone
  dragging,
  // folded: only the heading shows; onToggleFold flips it
  folded = false,
  onToggleFold,
}) {
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState(name);
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState("");

  const commitRename = () => {
    if (draft.trim() === name || !onRename(draft)) setDraft(name);
    setRenaming(false);
  };
  const add = () => {
    if (!text.trim()) return;
    onAdd(text.trim());
    setText("");
  };

  return (
    <section className="mt-5">
      <div className="group flex items-center gap-2 mb-2">
        {renaming ? (
          <input
            autoFocus
            maxLength={60}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") commitRename();
              if (e.key === "Escape") {
                setDraft(name);
                setRenaming(false);
              }
            }}
            onBlur={commitRename}
            aria-label="Section name"
            className="field px-2 py-0.5 text-sm"
          />
        ) : (
          <button
            type="button"
            onClick={onToggleFold}
            aria-expanded={!folded}
            className="flex items-center gap-2 font-semibold text-xs text-soft uppercase tracking-wide cursor-pointer"
          >
            <Chevron open={!folded} />
            {name}
            <span className="text-faint font-normal normal-case tracking-normal">
              ({tasks.length})
            </span>
          </button>
        )}
        <Popover
          panelClassName="w-40"
          button={({ toggle, open }) => (
            <button
              type="button"
              onClick={toggle}
              aria-label={`Actions for section ${name}`}
              className={`text-soft hover:text-main text-sm px-1 cursor-pointer transition-opacity ${
                open
                  ? "opacity-100"
                  : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
              }`}
            >
              ⋯
            </button>
          )}
        >
          {({ close }) => (
            <div className="flex flex-col">
              <button
                type="button"
                className="text-left px-2 py-1.5 text-sm rounded hover:pill cursor-pointer"
                onClick={() => {
                  setDraft(name);
                  setRenaming(true);
                  close();
                }}
              >
                ✎ Rename
              </button>
              <button
                type="button"
                className="text-left px-2 py-1.5 text-sm rounded hover:pill cursor-pointer text-soft"
                onClick={() => {
                  close();
                  onDelete();
                }}
              >
                ✕ Delete section
              </button>
              <p className="px-2 pt-1 text-xs text-faint">
                Its tasks stay, without a section.
              </p>
            </div>
          )}
        </Popover>
      </div>

      {/* folded: hidden, but still a drop target while a task is dragged */}
      {(!folded || dragging) && (
        <TaskGroup
          id={groupId(name)}
          tasks={folded ? [] : tasks}
          rowProps={rowProps}
          dragging={dragging}
          emptyLabel={`Drop into ${name}`}
        />
      )}

      {!folded &&
        (adding ? (
          <input
            autoFocus
            maxLength={200}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") add();
              if (e.key === "Escape") setAdding(false);
            }}
            onBlur={() => !text.trim() && setAdding(false)}
            placeholder={`Add to ${name}…`}
            aria-label={`Add a task to ${name}`}
            className="field w-full px-3 py-1.5 text-sm mt-1.5"
          />
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="mt-1.5 px-1 text-xs text-soft hover:text-main cursor-pointer"
          >
            + Add task
          </button>
        ))}
    </section>
  );
}
