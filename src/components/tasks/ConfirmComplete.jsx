// completion confirm - covers the task surface, asks before marking done.
// one horizontal line so it fits short surfaces: on a single task row
// (under ~64px tall) the task-name line hides, since the row itself already
// shows the name behind the dim overlay
export default function ConfirmComplete({ task, onConfirm, onCancel }) {
  return (
    <div className="confirm-complete absolute inset-0 z-10 overlay rounded-[inherit] flex items-center justify-center p-0.5">
      <div className="card-solid px-3 py-1 flex items-center gap-3 max-w-full shadow-lg">
        <div className="w-6 h-6 rounded-full pill flex items-center justify-center text-xs shrink-0">
          ✓
        </div>
        <div className="min-w-0">
          <p className="font-semibold text-main text-sm leading-tight">Done with this one?</p>
          {task?.text && (
            <p className="confirm-complete-name text-xs text-soft truncate max-w-56">
              {task.text}
            </p>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onCancel}
            className="text-xs text-soft hover:text-main px-3 py-1 cursor-pointer transition-colors"
          >
            Not yet
          </button>
          <button
            type="button"
            onClick={() => onConfirm(task.id)}
            className="button px-4 py-1 rounded-full text-xs cursor-pointer"
          >
            Mark done
          </button>
        </div>
      </div>
    </div>
  );
}
