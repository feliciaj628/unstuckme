import {
  useTaskTimer,
  startTaskTimer,
  pauseTaskTimer,
  resumeTaskTimer,
  keepGoingTaskTimer,
  stopTaskTimer,
} from "../../utils/taskTimer";
import { clock } from "../../utils/useTitleTimer";
import { isOnDay } from "../../utils/taskLog";
import { useToday } from "../../utils/useToday";
import { usePrefs } from "../../providers/prefs";
import TimerRing from "../ui/TimerRing";

const pillCls =
  "text-xs rounded-full px-2.5 py-0.5 cursor-pointer tabular-nums transition-colors";

// timer for a timed task ("work for 15 min"): ▶ 15:00 starts it, pause/stop
// while it runs, and when time's up: Done for today (logs the minutes),
// Keep going (another round), or Not yet. a task finished today can run
// another session, which stacks as a new round. renders nothing for tasks
// without work minutes
// ringSize: the timer ring's diameter (bigger on the Current focus card)
export default function TaskTimerControl({ task, onLogRound, ringSize = 18 }) {
  const timer = useTaskTimer();
  const today = useToday();
  const { stacking } = usePrefs();
  const minutes = task.workMinutes;
  if (!minutes) return null;
  // a finished task can run another session (a stacked round) only today,
  // and only with stacking on - unless its timer is already going
  const mine = timer?.taskId === task.id;
  if (task.done && !mine && (!stacking || !isOnDay(task.completedAt, today)))
    return null;
  if (!mine) {
    const unit = minutes === 1 ? "minute" : "minutes";
    const label = task.done
      ? `Work another ${minutes} ${unit}`
      : `Start a ${minutes}-minute timer`;
    return (
      <button
        type="button"
        onClick={() => startTaskTimer(task)}
        title={label}
        aria-label={label}
        className={`${pillCls} chip text-soft hover:text-main`}
      >
        ▶ {clock(minutes * 60)}
      </button>
    );
  }

  if (timer.status === "finished") {
    return (
      <span className="flex flex-wrap items-center justify-end gap-1.5">
        <span className="text-xs font-semibold text-main">Time's up!</span>
        <button
          type="button"
          onClick={() => {
            stopTaskTimer();
            onLogRound(timer.workedMinutes);
          }}
          className={`${pillCls} button`}
        >
          Done for today
        </button>
        <button
          type="button"
          onClick={keepGoingTaskTimer}
          className={`${pillCls} pill pill-hover text-main`}
        >
          Keep going
        </button>
        <button
          type="button"
          onClick={stopTaskTimer}
          title="Not yet: close the timer without logging"
          className={`${pillCls} text-soft hover:text-main`}
        >
          Not yet
        </button>
      </span>
    );
  }

  const running = timer.status === "running";
  return (
    <span className="flex items-center gap-1">
      {timer.rounds > 1 && (
        <span className="text-xs text-soft">round {timer.rounds}</span>
      )}
      <button
        type="button"
        onClick={running ? pauseTaskTimer : resumeTaskTimer}
        title={running ? "Pause timer" : "Resume timer"}
        aria-label={running ? "Pause timer" : "Resume timer"}
        className={`${pillCls} pill font-semibold text-main shadow-sm flex items-center gap-1.5 ${
          ringSize > 20 ? "pl-1 py-1 text-sm" : "pl-1"
        }`}
      >
        {/* the ring empties as the round runs out; the icon sits inside */}
        <TimerRing
          left={timer.left}
          total={timer.durationSec}
          size={ringSize}
          stroke={ringSize > 20 ? 3.5 : 2.5}
        >
          <span
            className="block leading-none"
            style={{ fontSize: Math.max(7, ringSize * 0.38) }}
          >
            {running ? "⏸" : "▶"}
          </span>
        </TimerRing>
        {clock(timer.left)}
      </button>
      <button
        type="button"
        onClick={stopTaskTimer}
        title="Stop timer"
        aria-label="Stop timer"
        className="text-xs text-soft hover:text-main cursor-pointer px-1"
      >
        ■
      </button>
    </span>
  );
}
