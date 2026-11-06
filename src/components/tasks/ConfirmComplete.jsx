// completion confirm - covers the task surface, asks before marking done.
// one compact line so it fits on a single task row:
//   Done?   Not yet   [ Mark done ]
// it always logs one round; repeating a task is a deliberate extra step
// (the +1 on a task finished today, see TaskRow), so ordinary completions
// never carry a count
export default function ConfirmComplete({ task, onConfirm, onCancel }) {
  return (
    <div className="confirm-complete absolute inset-0 z-10 overlay rounded-[inherit] flex items-center justify-center p-0.5">
      <div className="card-solid pl-4 pr-1.5 py-1 flex items-center gap-2 max-w-full shadow-lg">
        <p className="font-semibold text-main text-sm leading-none mr-1">
          Done?
        </p>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs text-soft hover:text-main px-2 py-1 rounded-full cursor-pointer transition-colors"
        >
          Not yet
        </button>
        <button
          type="button"
          onClick={() => onConfirm(task.id)}
          className="button rounded-full text-xs px-3.5 py-1 cursor-pointer shrink-0"
        >
          Mark done
        </button>
      </div>
    </div>
  );
}
