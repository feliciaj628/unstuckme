import Popover from "../ui/Popover";
import { localDateKey } from "../../utils/dates";
import { useToday } from "../../utils/useToday";
import ConfirmComplete from "./ConfirmComplete";
import { PRIORITY_EMOJIS } from "../../utils/TaskConstants";
import { useCalm, calmFlag } from "../../providers/calm";
import { usePrefs } from "../../providers/prefs";
import TaskTimerControl from "./TaskTimerControl";

// same 1-3 dot gauge the task list uses, so difficulty reads the same everywhere
const DIFF_FILL = { Easy: 1, Medium: 2, Hard: 3 };

function DiffDots({ level }) {
  const n = DIFF_FILL[level] || 0;
  return (
    <span className="inline-flex items-center gap-0.5" title={`Difficulty: ${level}`}>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className={`w-1.5 h-1.5 rounded-full ${i < n ? "bg-(--btn-bottom)" : "bg-(--field-border-lite) opacity-40"}`}
        />
      ))}
    </span>
  );
}

// kept outside render scope (like TaskWheel): only event handlers call it
const pickRandom = (list) => list[Math.floor(Math.random() * list.length)];

export default function CurrentFocus({
  tasks,
  focusId,
  setFocus,
  onRequestAdd,
  pendingConfirmID,
  requestComplete,
  confirmComplete,
  cancelComplete,
}) {
  const task = tasks.find((t) => t.id === focusId);
  const candidates = tasks.filter((t) => !t.done);
  // "Choose for me" draws only from today's list: tasks deferred to a later
  // day aren't shown there, so they're not picked either
  const todayKey = localDateKey(useToday());
  const todayOpen = candidates.filter(
    (t) => !t.deferredUntil || t.deferredUntil <= todayKey,
  );
  const chooseForMe = () => {
    const pool = todayOpen.filter((t) => t.id !== focusId);
    if (pool.length === 0) return;
    setFocus(pickRandom(pool).id);
  };
  const canReroll = todayOpen.some((t) => t.id !== focusId);
  const calm = useCalm();
  const simpleRows = calmFlag(calm, "simpleRows");
  const quietMeta = calmFlag(calm, "quietMeta");
  // calm's simpler rows or the Settings switch: check off without the overlay
  const askFirst = usePrefs().confirmComplete && !simpleRows;

  // body only - SortableWidget draws the card + header around this
  return (
    <div>
      {!task || task.done ? (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-soft italic">
            {task?.done ? "Focus completed, nice work!" : "Nothing pinned."}
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <Popover
              panelClassName="w-64"
              button={({ toggle }) => (
                <button
                  type="button"
                  onClick={toggle}
                  className="pill pill-hover text-soft px-3 py-1.5 rounded-full text-xs cursor-pointer whitespace-nowrap"
                >
                  Pick a goal ▾
                </button>
              )}
            >
              {({ close }) => (
                <div className="flex flex-col gap-0.5 max-h-60 overflow-y-auto">
                  {candidates.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setFocus(t.id);
                        close();
                      }}
                      className="text-left px-2 py-1.5 rounded text-sm text-main pill-hover cursor-pointer truncate"
                    >
                      {t.text}
                    </button>
                  ))}
                  {candidates.length === 0 && (
                    <p className="text-sm text-soft italic px-2 py-1">
                      No open goals.
                    </p>
                  )}
                </div>
              )}
            </Popover>
            {todayOpen.length > 0 && (
              <button
                type="button"
                onClick={chooseForMe}
                title="Pin a random goal from today's list"
                className="pill pill-hover text-soft px-3 py-1.5 rounded-full text-xs cursor-pointer whitespace-nowrap"
              >
                🎲 Choose for me
              </button>
            )}
            <button
              type="button"
              onClick={onRequestAdd}
              className="text-xs text-soft hover:text-main cursor-pointer py-1.5 -my-1.5 whitespace-nowrap"
            >
              or add a new one
            </button>
          </div>
        </div>
      ) : (
        <div className="relative flex items-center gap-4 rounded-xl pill pl-5 pr-3 py-4">
          {/* accent rail: marks this as the one thing that matters now */}
          <span
            aria-hidden="true"
            className="absolute left-0 top-3 bottom-3 w-1 rounded-full bg-(--btn-bottom)"
          />
          <input
            type="checkbox"
            aria-label={`Mark "${task.text}" done`}
            className="cursor-pointer w-6 h-6 shrink-0 accent-(--btn-bottom)"
            checked={false}
            onChange={() =>
              askFirst ? requestComplete(task.id) : confirmComplete(task.id)
            }
          />
          <div className="flex-1 min-w-0">
            <p className="text-lg font-semibold text-main leading-snug break-words">
              {task.text}
            </p>
            {!simpleRows && !quietMeta && (task.difficulty || task.priority || task.timeEstimate || task.category) && (
              <p className="mt-1 text-xs text-soft flex flex-wrap items-center gap-x-2 gap-y-1">
                {task.difficulty && <DiffDots level={task.difficulty} />}
                {[
                  task.priority && `${PRIORITY_EMOJIS[task.priority] || ""} ${task.priority} priority`.trim(),
                  task.timeEstimate,
                  task.category,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
          </div>
          <TaskTimerControl
            task={task}
            onLogRound={(minutes) => confirmComplete(task.id, minutes)}
            ringSize={30}
          />
          {canReroll && (
            <button
              type="button"
              onClick={chooseForMe}
              title="Pick a different goal"
              aria-label="Pick a different goal"
              className="shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-faint hover:text-main hover:bg-(--pill-hover) cursor-pointer transition-colors"
            >
              🎲
            </button>
          )}
          <button
            type="button"
            onClick={() => setFocus(null)}
            title="Unpin focus"
            aria-label="Unpin focus"
            className="shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-faint hover:text-main hover:bg-(--pill-hover) cursor-pointer transition-colors"
          >
            <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          </button>
        </div>
      )}

      {task && pendingConfirmID === task.id && (
        <ConfirmComplete
          task={task}
          onConfirm={confirmComplete}
          onCancel={cancelComplete}
        />
      )}
    </div>
  );
}
