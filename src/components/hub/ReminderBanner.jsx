import { isDue, sortReminders, useNow, useReminders } from "../../utils/reminders";

// app-wide: when a reminder comes due while the app is open, a gentle note
// at the bottom of the screen, one at a time (soonest first). Done ticks it
// off; OK just hides the note (the Hub card keeps it highlighted)
export default function ReminderBanner() {
  const { items, remove, markSeen } = useReminders();
  const now = useNow();
  const waiting = sortReminders(items).filter((r) => !r.seen && isDue(r, now));
  const r = waiting[0];

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-30 max-w-[90vw]"
    >
      {r && (
        <div className="card-solid shadow-lg rounded-full pl-4 pr-1.5 py-1 flex items-center gap-2 text-sm">
          <span aria-hidden="true">⏰</span>
          <span className="text-main truncate">{r.text}</span>
          {waiting.length > 1 && (
            <span className="text-xs text-soft shrink-0">+{waiting.length - 1}</span>
          )}
          <button
            type="button"
            onClick={() => markSeen(r.id)}
            className="pill pill-hover rounded-full px-3 py-1 text-xs text-soft hover:text-main cursor-pointer shrink-0"
          >
            OK
          </button>
          <button
            type="button"
            onClick={() => remove(r.id)}
            className="button rounded-full px-3 py-1 text-xs cursor-pointer shrink-0"
          >
            Done
          </button>
        </div>
      )}
    </div>
  );
}
