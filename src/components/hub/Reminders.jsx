import { useState } from "react";
import { localDateKey } from "../../utils/dates";
import {
  isDue,
  sortReminders,
  useNow,
  useReminders,
  whenLabel,
} from "../../utils/reminders";

// Hub card: reminders soonest first, due and overdue ones highlighted;
// ticking one off deletes it, and hovering a row shows ✎ (edit in place)
// and × (delete). the add row shows in Edit layout only, like the other
// widgets' add forms (empty, the card is one slim "+ Add" line that opens
// it). the app-wide "due now" banner is ReminderBanner.
// body only - SortableWidget draws the card + header around this
export default function Reminders({ editMode = false }) {
  const { items, add, remove, update } = useReminders();
  const now = useNow();
  // the reminder being edited in place
  const [editing, setEditing] = useState(null);

  return (
    <div className="flex flex-col gap-3">
      {items.length > 0 && (
        <ul className="flex flex-col gap-1">
          {sortReminders(items).map((r) => {
            if (editing === r.id)
              return (
                <li key={r.id} className="pill rounded-md p-2">
                  <ReminderForm
                    initial={r}
                    submitLabel="Save"
                    onSubmit={(fields) => {
                      update(r.id, fields);
                      setEditing(null);
                    }}
                    onCancel={() => setEditing(null)}
                  />
                </li>
              );
            const due = isDue(r, now);
            return (
              <li
                key={r.id}
                className={`group flex items-center gap-2.5 rounded-md px-3 py-1.5 ${
                  due ? "notice-warn" : ""
                }`}
              >
                <button
                  type="button"
                  onClick={() => remove(r.id)}
                  aria-label={`Done: ${r.text}`}
                  title="Done"
                  className="w-4.5 h-4.5 shrink-0 rounded-full border-2 border-(--field-border-lite) hover:border-(--btn-bottom) hover:bg-(--btn-bottom)/20 cursor-pointer transition-colors"
                />
                <span className="flex-1 min-w-0 text-sm text-main break-words">
                  {r.text}
                </span>
                {r.date && (
                  <span
                    className={`text-xs shrink-0 ${due ? "text-warn font-medium" : "text-soft"}`}
                  >
                    {whenLabel(r, now)}
                  </span>
                )}
                <span className="flex items-center gap-1.5 shrink-0 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 pointer-coarse:opacity-100 transition-opacity">
                  <button
                    type="button"
                    onClick={() => setEditing(r.id)}
                    title="Edit reminder"
                    aria-label={`Edit ${r.text}`}
                    className="text-soft hover:text-main cursor-pointer px-0.5"
                  >
                    ✎
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(r.id)}
                    title="Delete reminder"
                    aria-label={`Delete ${r.text}`}
                    className="text-(--btn-bottom) cursor-pointer px-0.5"
                  >
                    ×
                  </button>
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {editMode && <ReminderForm submitLabel="Add" onSubmit={add} minToday />}
    </div>
  );
}

// text + optional day + time. adding starts empty and clears after each
// add; editing starts from the reminder. minToday: no past days (adding
// only - an overdue reminder being edited keeps its date valid)
function ReminderForm({ initial, submitLabel, onSubmit, onCancel, minToday }) {
  const [text, setText] = useState(initial?.text || "");
  const [date, setDate] = useState(initial?.date || "");
  const [time, setTime] = useState(initial?.time || "");

  const submit = (e) => {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    onSubmit({ text: t, date, time });
    if (!initial) {
      setText("");
      setDate("");
      setTime("");
    }
  };

  return (
    <form
      onSubmit={submit}
      onKeyDown={(e) => e.key === "Escape" && onCancel?.()}
      className="flex flex-wrap items-center gap-2"
    >
      <input
        className="field flex-1 min-w-40 text-sm"
        placeholder="Remind me to…"
        aria-label={initial ? "Reminder" : "New reminder"}
        value={text}
        onChange={(e) => setText(e.target.value)}
        autoFocus={!!initial}
      />
      <input
        type="date"
        min={minToday ? localDateKey() : undefined}
        aria-label="Day (optional)"
        className="field px-2 py-1 text-sm cursor-pointer"
        value={date}
        onChange={(e) => setDate(e.target.value)}
      />
      <input
        type="time"
        aria-label="Time (optional)"
        className="field px-2 py-1 text-sm cursor-pointer"
        value={time}
        onChange={(e) => setTime(e.target.value)}
      />
      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          className="text-sm text-soft pill-hover rounded px-3 py-1 cursor-pointer shrink-0"
        >
          Cancel
        </button>
      )}
      <button
        type="submit"
        disabled={!text.trim()}
        className="button px-3 py-1.5 rounded text-sm cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {submitLabel}
      </button>
    </form>
  );
}
