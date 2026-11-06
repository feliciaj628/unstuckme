import { useEffect, useState } from "react";
import { useCategories } from "../../providers/categories";
import { useCalm } from "../../providers/calm";
import { usePrefs } from "../../providers/prefs";
import { celebrate } from "../../utils/celebrate";
import { newId } from "../../utils/ids";
import { addCompletion, removeCompletion } from "../../utils/progress";
import { withRound, withoutRound } from "../../utils/taskLog";
import { localDateKey } from "../../utils/dates";
import { useToday } from "../../utils/useToday";
import { clock, useTitleTimer } from "../../utils/useTitleTimer";
import TimerRing from "../ui/TimerRing";

const DURATIONS = [5, 10, 15];
const HISTORY_KEY = "challengeHistory";

// ⚡ Lightning Round: pick a time, then knock out as many small tasks as you
// can. no target and nothing to fail - the end screen just shows what got
// done. checking a goal off here completes it for real (it counts on the
// stats like anywhere else); tiny things can be typed in and are logged as
// done today's goals on the spot.
export default function LightningRound({ tasks, setTasks, setProgress, onExit }) {
  const { categories } = useCategories();
  const calm = useCalm();
  const prefs = usePrefs();
  const today = useToday();
  const [duration, setDuration] = useState(5);
  const [customMin, setCustomMin] = useState("");
  const [phase, setPhase] = useState("setup"); // setup | running | over
  const [endsAt, setEndsAt] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const [round, setRound] = useState(1);
  const [done, setDone] = useState([]); // { taskId, entryId, at, text, round }
  const [quick, setQuick] = useState("");

  const left =
    endsAt == null ? duration * 60 : Math.max(0, Math.ceil((endsAt - now) / 1000));

  useEffect(() => {
    if (phase !== "running") return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= endsAt) setPhase("over");
    }, 500);
    return () => clearInterval(id);
  }, [phase, endsAt]);

  useTitleTimer(phase === "running" ? `${clock(left)} left` : null);

  // celebrate + record each finished round
  useEffect(() => {
    if (phase !== "over") return;
    celebrate({ calm, prefs });
    try {
      const history = JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
      history.push({
        type: "lightning",
        secs: duration * 60,
        count: done.filter((d) => d.round === round).length,
        success: true,
        at: new Date().toISOString(),
      });
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(-100)));
    } catch {
      /* corrupt history - skip */
    }
    // only when a round ends, not on every change while it's over
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const startRound = () => {
    const t = Date.now();
    setNow(t);
    setEndsAt(t + duration * 60 * 1000);
    setPhase("running");
  };

  const keepGoing = () => {
    setRound((r) => r + 1);
    startRound();
  };

  const todayKey = localDateKey(today);
  const open = tasks.filter(
    (t) => !t.done && !(t.deferredUntil && t.deferredUntil > todayKey),
  );

  const logDone = (updated, text, quick = false) => {
    const entry = updated.log[updated.log.length - 1];
    setDone((d) => [
      ...d,
      { taskId: updated.id, entryId: entry.id, at: entry.at, text, round, quick },
    ]);
  };

  const complete = (task) => {
    const at = new Date().toISOString();
    const updated = withRound(task, { at });
    setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
    setProgress((prev) => addCompletion(prev, task.category, categories, at));
    logDone(updated, task.text);
  };

  // a tiny thing typed in mid-round: added to today's goals, already done
  const addQuick = () => {
    const text = quick.trim();
    if (!text) return;
    const at = new Date().toISOString();
    const task = withRound(
      {
        id: newId(),
        text,
        category: "",
        difficulty: "",
        priority: "",
        timeEstimate: "",
        done: false,
        description: "",
        subtasks: [],
      },
      { at },
    );
    setTasks((prev) => [...prev, task]);
    setProgress((prev) => addCompletion(prev, "", categories, at));
    logDone(task, text, true);
    setQuick("");
  };

  // undo takes the round back; a typed-in tiny thing is removed entirely
  // rather than left behind as an open goal
  const undo = (item) => {
    const task = tasks.find((t) => t.id === item.taskId);
    setTasks((prev) =>
      item.quick
        ? prev.filter((t) => t.id !== item.taskId)
        : prev.map((t) =>
            t.id === item.taskId ? withoutRound(t, item.entryId) : t,
          ),
    );
    setProgress((prev) =>
      removeCompletion(prev, task?.category ?? "", categories, item.at),
    );
    setDone((d) => d.filter((x) => x !== item));
  };

  const thisRound = done.filter((d) => d.round === round);

  /* ---------- setup ---------- */
  if (phase === "setup") {
    return (
      <div className="card mx-auto max-w-md p-8 flex flex-col gap-4">
        <p className="text-soft text-sm text-center">
          Knock out as many small tasks as you can before time's up. No target,
          nothing to fail: whatever you get done counts.
        </p>
        <div>
          <p className="font-bold text-main mb-2">How long?</p>
          <div className="flex gap-2 flex-wrap">
            {DURATIONS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setDuration(m);
                  setCustomMin("");
                }}
                className={`px-3 py-1.5 rounded-full text-sm border cursor-pointer ${
                  duration === m && !customMin
                    ? "pill font-bold"
                    : "border-transparent hover:pill"
                }`}
              >
                {m} min
              </button>
            ))}
            <input
              type="number"
              min="1"
              max="120"
              value={customMin}
              placeholder="Custom"
              onChange={(e) => {
                setCustomMin(e.target.value);
                const v = parseInt(e.target.value, 10);
                if (v > 0) setDuration(Math.min(v, 120));
              }}
              className="field px-2 py-1 text-sm w-24"
            />
          </div>
        </div>
        <div className="flex gap-2 justify-center">
          <button
            type="button"
            className="button px-4 py-2 rounded"
            onClick={startRound}
          >
            Start ⚡
          </button>
          <button
            type="button"
            className="text-sm text-soft underline cursor-pointer"
            onClick={onExit}
          >
            Back
          </button>
        </div>
      </div>
    );
  }

  /* ---------- round over ---------- */
  if (phase === "over") {
    const n = thisRound.length;
    return (
      <div className="card mx-auto max-w-md p-8 text-center flex flex-col gap-4">
        <p className="text-2xl font-bold text-main">
          {n > 0
            ? `Lightning round done! You knocked out ${n} ${n === 1 ? "thing" : "things"} ⚡`
            : "Round over. Every round is practice."}
        </p>
        {round > 1 && (
          <p className="text-sm text-soft">
            {done.length} total across {round} rounds
          </p>
        )}
        {n > 0 && (
          <ul className="text-left flex flex-col gap-1.5">
            {thisRound.map((item) => (
              <li key={`${item.taskId}-${item.entryId}`} className="pill rounded-md px-3 py-1.5 text-sm text-soft">
                ✓ {item.text}
              </li>
            ))}
          </ul>
        )}
        <div className="flex gap-2 justify-center">
          <button type="button" className="button px-4 py-2 rounded" onClick={keepGoing}>
            Keep going
          </button>
          <button
            type="button"
            className="pill pill-hover px-4 py-2 rounded text-main cursor-pointer"
            onClick={onExit}
          >
            Finish
          </button>
        </div>
      </div>
    );
  }

  /* ---------- running ---------- */
  return (
    <div className="card mx-auto max-w-md p-6 flex flex-col gap-4">
      <div className="flex flex-col items-center">
        <TimerRing left={left} total={duration * 60} size={168}>
          <span className="flex flex-col items-center">
            <span className="text-4xl font-bold text-main tabular-nums">
              {clock(left)}
            </span>
            <span className="text-sm text-soft mt-1">
              {thisRound.length} done{round > 1 ? ` · round ${round}` : ""}
            </span>
          </span>
        </TimerRing>
      </div>

      <div className="flex gap-2">
        <input
          value={quick}
          onChange={(e) => setQuick(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addQuick()}
          placeholder="Did something tiny? Type it, press Enter"
          className="field flex-1 min-w-0 text-sm px-3 py-1.5"
        />
        <button
          type="button"
          onClick={addQuick}
          disabled={!quick.trim()}
          className="button px-3 py-1.5 rounded text-sm cursor-pointer disabled:opacity-50"
        >
          Done
        </button>
      </div>

      <div className="flex flex-col gap-1.5 max-h-72 overflow-y-auto">
        {open.length === 0 ? (
          <p className="text-sm text-soft italic text-center py-2">
            No open goals. Type tiny things above as you do them.
          </p>
        ) : (
          open.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => complete(t)}
              className="pill pill-hover rounded-md px-3 py-2 text-left text-sm text-main flex items-center gap-2.5 cursor-pointer"
            >
              <span className="w-4 h-4 rounded border border-(--field-border) shrink-0" />
              {t.text}
            </button>
          ))
        )}
      </div>

      {thisRound.length > 0 && (
        <div className="flex flex-col gap-1">
          <p className="text-xs font-semibold text-soft">Done this round</p>
          {thisRound.map((item) => (
            <div
              key={`${item.taskId}-${item.entryId}`}
              className="flex items-center justify-between text-sm text-faint"
            >
              <span className="line-through truncate">{item.text}</span>
              <button
                type="button"
                onClick={() => undo(item)}
                className="text-xs text-soft hover:text-main underline cursor-pointer shrink-0 ml-2"
              >
                undo
              </button>
            </div>
          ))}
        </div>
      )}

      <button
        type="button"
        className="text-sm text-soft underline cursor-pointer self-center"
        onClick={() => setPhase("over")}
      >
        I'm done early
      </button>
    </div>
  );
}
