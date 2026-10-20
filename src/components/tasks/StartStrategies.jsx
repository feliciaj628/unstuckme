import { useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { useCalm, calmFlag } from "../../providers/calm";

// shared by the task row menu and the /start page; onDone runs after the
// strategy has updated the task

export function TwoMinuteStart({ task, updateTask, onDone }) {
  const [left, setLeft] = useState(120);
  const [running, setRunning] = useState(false);
  const timer = useRef(null);
  const calm = useCalm();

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

  const finish = () => {
    clearInterval(timer.current);
    updateTask(task.id, {
      started: true,
      startedAt: new Date().toISOString(),
    });
    if (!calmFlag(calm, "reduceMotion")) {
      confetti({ particleCount: 40, spread: 70, origin: { y: 0.6 } });
    }
    onDone();
  };

  const mm = Math.floor(left / 60);
  const ss = String(left % 60).padStart(2, "0");
  return (
    <div className="flex flex-col items-center gap-2 py-1">
      <p className="text-xs text-soft text-center">
        Work on it for 2 minutes. That already counts as a win.
      </p>
      <p className="text-3xl font-bold text-main tabular-nums">
        {mm}:{ss}
      </p>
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


export function BreakItDown({ task, updateTask, onDone }) {
  const [text, setText] = useState("");
  const add = () => {
    if (!text.trim()) return;
    updateTask(task.id, {
      subtasks: [
        ...task.subtasks,
        { id: Date.now(), done: false, text: text.trim() },
      ],
    });
    setText("");
  };
  return (
    <div className="flex flex-col gap-2 py-1">
      <p className="text-xs text-soft">
        List a few small steps — put the easiest one first. Each should feel
        doable on its own.
      </p>
      {task.subtasks.length > 0 && (
        <ol className="flex flex-col gap-1 text-sm">
          {task.subtasks.map((s, i) => (
            <li
              key={s.id}
              className={`flex gap-1.5 ${s.done ? "line-through text-soft" : ""}`}
            >
              {i === 0 && !s.done && (
                <span className="text-xs text-faint shrink-0 pt-0.5">start →</span>
              )}
              {s.text}
            </li>
          ))}
        </ol>
      )}
      <input
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && add()}
        placeholder={
          task.subtasks.length === 0
            ? "The tiniest first step — e.g. open the doc"
            : "Next small step, then Enter"
        }
        className="field px-2 py-1 text-sm w-full"
      />
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={add}
          className="chip px-3 py-1 rounded text-sm cursor-pointer hover:brightness-95"
        >
          Add step
        </button>
        <button
          type="button"
          onClick={onDone}
          disabled={task.subtasks.length === 0}
          className="button px-3 py-1 rounded text-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Done
        </button>
      </div>
    </div>
  );
}

// smallest step: just name the tiniest first move — no list required
export function SmallestStep({ task, updateTask, onDone }) {
  const [text, setText] = useState("");
  const submit = () => {
    if (!text.trim()) return;
    updateTask(task.id, {
      subtasks: [
        ...task.subtasks,
        { id: Date.now(), done: false, text: text.trim(), firstStep: true },
      ],
    });
    onDone();
  };
  return (
    <div className="flex flex-col gap-2 py-1">
      <p className="text-xs text-soft">
        Don't plan the whole thing — just name the smallest possible first
        move. Open the doc. Put on shoes. One line.
      </p>
      <input
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
        placeholder="e.g. Open the doc"
        className="field px-2 py-1 text-sm w-full"
      />
      <button
        type="button"
        onClick={submit}
        className="button px-3 py-1 rounded text-sm cursor-pointer self-end"
      >
        That's the step
      </button>
    </div>
  );
}

// build momentum: knock out a small, unrelated win first, then ride it
// into the big task. Saved as the first step so the order stays visible.
export function Momentum({ task, updateTask, onDone }) {
  const [text, setText] = useState("");
  const submit = () => {
    if (!text.trim()) return;
    updateTask(task.id, {
      subtasks: [
        ...task.subtasks,
        { id: Date.now(), done: false, text: `Warm up: ${text.trim()}`, firstStep: true },
      ],
    });
    onDone();
  };
  return (
    <div className="flex flex-col gap-2 py-1">
      <p className="text-xs text-soft">
        Don't start with this one. Pick something small and unrelated you can
        finish in a few minutes. One quick win gets you moving, then come back.
      </p>
      <input
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
        placeholder="e.g. Wash three dishes"
        className="field px-2 py-1 text-sm w-full"
      />
      <button
        type="button"
        onClick={submit}
        className="button px-3 py-1 rounded text-sm cursor-pointer self-end"
      >
        Save the warm-up
      </button>
    </div>
  );
}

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
            {left === 0 ? "Done — I'm a bit calmer" : "I've breathed enough"}
          </button>
        )}
      </div>
      {running && (
        <p className="text-xs text-faint tabular-nums">{left}s left</p>
      )}
    </div>
  );
}

// permission-slip: define the sloppy version and save it as the first step
export function HalfAss({ task, updateTask, onDone }) {
  const [text, setText] = useState("");
  const submit = () => {
    if (!text.trim()) return;
    updateTask(task.id, {
      subtasks: [
        ...task.subtasks,
        { id: Date.now(), done: false, text: text.trim(), firstStep: true },
      ],
      // note the permission in the description so it stays with the task
      description: task.description
        ? task.description
        : "Permission to half-ass this. The bar is a sloppy version, not a good one.",
    });
    onDone();
  };
  return (
    <div className="flex flex-col gap-2 py-1">
      <p className="text-xs text-soft">
        What would the half-assed version look like? Ugly counts. Done counts
        more than good.
      </p>
      <input
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
        placeholder="e.g. Write 3 messy sentences, no editing"
        className="field px-2 py-1 text-sm w-full"
      />
      <button
        type="button"
        onClick={submit}
        className="button px-3 py-1 rounded text-sm cursor-pointer self-end"
      >
        Save the sloppy version
      </button>
    </div>
  );
}

// exposure: list micro-exposures from easiest to hardest, then do step one
export function Exposure({ task, updateTask, onDone }) {
  const [text, setText] = useState("");
  const [step, setStep] = useState(0);
  const ladder = task.subtasks.filter((s) => s.exposure);

  const add = () => {
    if (!text.trim()) return;
    updateTask(task.id, {
      subtasks: [
        ...task.subtasks,
        { id: Date.now(), done: false, text: text.trim(), exposure: true },
      ],
    });
    setText("");
  };
  const markDone = (id) => {
    updateTask(task.id, {
      subtasks: task.subtasks.map((s) =>
        s.id === id ? { ...s, done: true } : s,
      ),
    });
    setStep((n) => n + 1);
  };

  return (
    <div className="flex flex-col gap-2 py-1">
      <p className="text-xs text-soft">
        List tiny exposures, easiest first — like "just open the doc". Each one
        you do makes the next less scary.
      </p>
      {ladder.length > 0 && (
        <ol className="flex flex-col gap-1 text-sm">
          {ladder.map((s, i) => (
            <li
              key={s.id}
              className={`flex items-center gap-2 ${
                s.done ? "line-through text-soft" : ""
              } ${i === step && !s.done ? "font-semibold text-main" : ""}`}
            >
              <button
                type="button"
                onClick={() => !s.done && markDone(s.id)}
                className="chip w-4 h-4 rounded-full border border-gray-300 shrink-0 cursor-pointer hover:border-green-400"
                title={s.done ? "Done" : "Mark this exposure done"}
              />
              <span className="flex-1">
                {i + 1}. {s.text}
              </span>
            </li>
          ))}
        </ol>
      )}
      <input
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && add()}
        placeholder={
          ladder.length === 0
            ? "e.g. Just open the doc, nothing else"
            : "Next step, a little bigger"
        }
        className="field px-2 py-1 text-sm w-full"
      />
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={add}
          className="chip px-3 py-1 rounded text-sm cursor-pointer hover:brightness-95"
        >
          Add exposure
        </button>
        <button
          type="button"
          onClick={onDone}
          disabled={ladder.length === 0 || !ladder.some((s) => s.done)}
          className="button px-3 py-1 rounded text-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Done for today
        </button>
      </div>
    </div>
  );
}

// ease the transition: trade something small to make the switch less abrupt
export function Transition({ task, updateTask, onDone }) {
  const [text, setText] = useState("");
  const submit = () => {
    if (!text.trim()) return;
    updateTask(task.id, {
      subtasks: [
        ...task.subtasks,
        { id: Date.now(), done: false, text: `Ease in: ${text.trim()}`, firstStep: true },
      ],
    });
    onDone();
  };
  return (
    <div className="flex flex-col gap-2 py-1">
      <p className="text-xs text-soft">
        Switching is the hard part. What can you compromise to make starting
        easier? e.g. "start on the couch, not the desk" or "just 10 minutes,
        then I can stop".
      </p>
      <input
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
        placeholder="e.g. Start where I'm already sitting"
        className="field px-2 py-1 text-sm w-full"
      />
      <button
        type="button"
        onClick={submit}
        className="button px-3 py-1 rounded text-sm cursor-pointer self-end"
      >
        Save as the on-ramp
      </button>
    </div>
  );
}

// refine: turn the vague "not good enough" feeling into named weak spots —
// each one becomes a concrete fix step on the task
export function Refine({ task, updateTask, onDone }) {
  const [text, setText] = useState("");
  const fixes = task.subtasks.filter((s) => s.fixup);

  const add = () => {
    if (!text.trim()) return;
    updateTask(task.id, {
      subtasks: [
        ...task.subtasks,
        { id: Date.now(), done: false, text: `Fix: ${text.trim()}`, fixup: true },
      ],
    });
    setText("");
  };

  return (
    <div className="flex flex-col gap-2 py-1">
      <p className="text-xs text-soft">
        You already have a draft — "not good enough" is a feeling, not a step.
        Name the specific spots that could be better (a paragraph, a section, a
        detail). Each one becomes a fix you can actually do.
      </p>
      {fixes.length > 0 && (
        <ol className="flex flex-col gap-1 text-sm">
          {fixes.map((s, i) => (
            <li
              key={s.id}
              className={`flex items-center gap-2 ${
                s.done ? "line-through text-soft" : ""
              }`}
            >
              <span className="text-xs text-faint shrink-0">{i + 1}.</span>
              <span className="flex-1">{s.text}</span>
            </li>
          ))}
        </ol>
      )}
      <input
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && add()}
        placeholder={
          fixes.length === 0
            ? "e.g. The intro paragraph rambles"
            : "Another weak spot, then Enter"
        }
        className="field px-2 py-1 text-sm w-full"
      />
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={add}
          className="chip px-3 py-1 rounded text-sm cursor-pointer hover:brightness-95"
        >
          Add fix
        </button>
        <button
          type="button"
          onClick={onDone}
          disabled={fixes.length === 0}
          className="button px-3 py-1 rounded text-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Done listing
        </button>
      </div>
    </div>
  );
}

// rebel: reverse psychology — you are NOT allowed to do the task itself,
// only the trivial precursor step. Rebelling "upward" does the rest.
export function Rebel({ task, updateTask, onDone }) {
  const [text, setText] = useState("");
  const submit = () => {
    if (!text.trim()) return;
    updateTask(task.id, {
      subtasks: [
        ...task.subtasks,
        {
          id: Date.now(),
          done: false,
          text: `Only this, nothing more: ${text.trim()}`,
          firstStep: true,
        },
      ],
    });
    onDone();
  };
  return (
    <div className="flex flex-col gap-2 py-1">
      <p className="text-xs text-soft">
        You're officially banned from doing this task. You're only allowed the
        tiny precursor — "I'm not going to the store, I'm just getting
        dressed." What's your not-the-task step?
      </p>
      <input
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
        placeholder="e.g. Just put my shoes on"
        className="field px-2 py-1 text-sm w-full"
      />
      <button
        type="button"
        onClick={submit}
        className="button px-3 py-1 rounded text-sm cursor-pointer self-end"
      >
        Ban the task
      </button>
    </div>
  );
}
