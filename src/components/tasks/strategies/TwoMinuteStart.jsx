import { useEffect, useRef, useState } from "react";
import { useCalm } from "../../../providers/calm";
import { usePrefs } from "../../../providers/prefs";
import { celebrate } from "../../../utils/celebrate";
import { clock, useTitleTimer } from "../../../utils/useTitleTimer";
import TimerRing from "../../ui/TimerRing";

export function TwoMinuteStart({ task, updateTask, onDone }) {
  const [left, setLeft] = useState(120);
  const [running, setRunning] = useState(false);
  const timer = useRef(null);
  const calm = useCalm();
  const prefs = usePrefs();

  useEffect(() => () => clearInterval(timer.current), []);
  useTitleTimer(running ? `${clock(left)} left` : null);

  const start = () => {
    setRunning(true);
    timer.current = setInterval(() => {
      setLeft((s) => {
        if (s <= 1) {
          clearInterval(timer.current);
          setRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
  };

  const finish = () => {
    clearInterval(timer.current);
    updateTask(task.id, {
      started: true,
      startedAt: new Date().toISOString(),
    });
    celebrate({ calm, prefs }, { particleCount: 40, spread: 70, origin: { y: 0.6 } });
    onDone();
  };

  const mm = Math.floor(left / 60);
  const ss = String(left % 60).padStart(2, "0");
  return (
    <div className="flex flex-col items-center gap-2 py-1">
      <p className="text-xs text-soft text-center">
        Work on it for 2 minutes. That already counts as a win.
      </p>
      <TimerRing left={left} total={120} size={112}>
        <span className="text-3xl font-bold text-main tabular-nums">
          {mm}:{ss}
        </span>
      </TimerRing>
      {!running && left > 0 && (
        <button
          type="button"
          onClick={start}
          className="button px-4 py-1 rounded text-sm cursor-pointer"
        >
          Start timer
        </button>
      )}
      <button
        type="button"
        onClick={finish}
        className="text-xs text-soft cursor-pointer hover:text-main"
      >
        {left === 0 ? "Done, it counts ✓" : "Mark started early"}
      </button>
    </div>
  );
}
