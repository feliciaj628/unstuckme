import { useEffect, useRef, useState } from "react";

// calm-mode-friendly guided breath: a slow box-breathing circle (4s in,
// 4s hold, 4s out, 4s hold) for one minute. Pure CSS animation, honors
// reduceMotion via the data-calm transition squash (it fades text instead).
export function Breather({ onDone }) {
  const [running, setRunning] = useState(false);
  const [left, setLeft] = useState(60);
  const timer = useRef(null);

  useEffect(() => () => clearInterval(timer.current), []);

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
  const stop = () => {
    clearInterval(timer.current);
    setRunning(false);
  };

  // phase label follows the 16s box-breathing cycle
  const phase =
    left === 0 ? "Done" : ["Breathe in…", "Hold…", "Breathe out…", "Hold…"][
      Math.floor((60 - left) / 4) % 4
    ];

  return (
    <div className="flex flex-col items-center gap-3 py-2">
      <div className="relative w-32 h-32 flex items-center justify-center">
        <div
          className={`absolute inset-0 rounded-full border-4 border-(--btn-bottom) ${
            running ? "breath-circle" : "opacity-40"
          }`}
        />
        <span className="text-xs font-semibold text-main whitespace-nowrap px-2">
          {phase}
        </span>
      </div>
      <p className="text-xs text-soft text-center">
        One minute of slow breathing. You don't have to do anything else yet.
      </p>
      <div className="flex gap-2">
        {!running ? (
          <button
            type="button"
            onClick={start}
            disabled={left === 0}
            className="button px-4 py-1.5 rounded text-sm cursor-pointer disabled:opacity-50"
          >
            {left === 60 ? "Start" : "Resume"}
          </button>
        ) : (
          <button
            type="button"
            onClick={stop}
            className="chip px-4 py-1.5 rounded text-sm cursor-pointer"
          >
            Pause
          </button>
        )}
        {(left === 0 || !running) && (
          <button
            type="button"
            onClick={onDone}
            className="button px-4 py-1.5 rounded text-sm cursor-pointer"
          >
            {left === 0 ? "Done, I'm a bit calmer" : "I've breathed enough"}
          </button>
        )}
      </div>
      {running && (
        <p className="text-xs text-faint tabular-nums">{left}s left</p>
      )}
    </div>
  );
}
