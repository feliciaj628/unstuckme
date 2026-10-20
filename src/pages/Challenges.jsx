import { useCallback, useEffect, useState } from "react";
import confetti from "canvas-confetti";
import { useCalm, calmFlag } from "../providers/calm";
import { Link, useLocation } from "react-router-dom";
import PageTitle from "../components/ui/PageTitle";

const CHALLENGES = [
  {
    id: "endurance",
    emoji: "⏱️",
    title: "How Long Can You Work?",
    desc: "Keep working until the timer runs out",
    // countdown -> success when it hits zero
    mode: "countdown",
  },
  {
    id: "speedrun",
    emoji: "🏃",
    title: "Speedrun",
    desc: "Finish as quickly as possible",
    // count-up -> success when you hit Done; records best time
    mode: "countup",
  },
  {
    id: "oneshot",
    emoji: "🎯",
    title: "One Shot",
    desc: "Finish without interruptions — leaving the page fails the run",
    mode: "countup",
  },
  {
    id: "beatyourself",
    emoji: "📈",
    title: "Beat Yourself",
    desc: "Beat your previous best time",
    mode: "countup",
  },
  {
    id: "smalleststep",
    emoji: "🧩",
    title: "Smallest Step",
    desc: "Make progress without finishing",
    mode: "none",
  },
  {
    id: "combo",
    emoji: "🔥",
    title: "Combo",
    desc: "Complete 3 tiny tasks in a row",
    mode: "none",
  },
];

const DURATIONS = [5, 10, 20];
const BEST_KEY = "challengeBest";
const HISTORY_KEY = "challengeHistory";

function loadBest() {
  try {
    return JSON.parse(localStorage.getItem(BEST_KEY)) || {};
  } catch {
    return {};
  }
}

function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
  } catch {
    return [];
  }
}

function formatTime(secs) {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function Challenges({ tasks = [] }) {
  const [challenge, setChallenge] = useState(null);
  const [duration, setDuration] = useState(null); // minutes, null until picked
  const [customMin, setCustomMin] = useState("");
  const [taskId, setTaskId] = useState("");
  const [session, setSession] = useState(null); // {start, durationSec}
  const calm = useCalm();
  const [result, setResult] = useState(null); // {success, message}
  const [elapsed, setElapsed] = useState(0);
  const [comboDone, setComboDone] = useState([]);
  const [stepNote, setStepNote] = useState("");
  const [best, setBest] = useState(loadBest);
  const { state } = useLocation();
  const backTo = state?.from === "/hub" ? "/hub" : "/play";
  const activeTasks = tasks.filter((t) => !t.done);

  // countdown ticker
  // elapsed ticker
  useEffect(() => {
    if (!session) return;
    const tick = setInterval(
      () => setElapsed(Math.floor((Date.now() - session.start) / 1000)),
      500,
    );
    return () => clearInterval(tick);
  }, [session]);

  const finish = useCallback(
    (success, extra = {}, secsOverride = null) => {
      const secs = secsOverride ?? elapsed;
    const history = loadHistory();
    history.push({
      type: challenge.id,
      secs,
      success,
      at: new Date().toISOString(),
    });
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(-100)));

    // count-up modes record best time
    if (success && challenge.mode === "countup") {
      const prev = best[challenge.id];
      if (!prev || secs < prev) {
        const next = { ...best, [challenge.id]: secs };
        setBest(next);
        localStorage.setItem(BEST_KEY, JSON.stringify(next));
      }
    }
    // endurance records longest completed duration
    if (success && challenge.mode === "countdown") {
      const prev = best[challenge.id];
      if (!prev || session.durationSec > prev) {
        const next = { ...best, [challenge.id]: session.durationSec };
        setBest(next);
        localStorage.setItem(BEST_KEY, JSON.stringify(next));
      }
    }
    if (success && !calmFlag(calm, "reduceMotion")) {
      confetti({ particleCount: 60, spread: 120, origin: { y: 0.7 } });
    }

    if (challenge.id === "beatyourself" && success) {
      const prev = best.beatyourself;
      const beat = !prev || secs < prev;
      setResult({
        success: beat,
        message: beat
          ? `New best: ${formatTime(secs)}!`
          : `${formatTime(secs)} — didn't beat ${formatTime(prev)}.`,
      });
    } else {
      setResult({
        success,
        message: success ? "Challenge complete!" : "Failed.",
        ...extra,
      });
    }
    },
    [challenge, session, elapsed, best, calm],
  );

  // countdown (endurance): reaching zero = success
  useEffect(() => {
    if (!session?.durationSec || result) return;
    const t = setTimeout(() => {
      finish(true, { message: "You made it — time's up!" }, session.durationSec);
    }, session.durationSec * 1000);
    return () => clearTimeout(t);
  }, [session, result, finish]);

  // One Shot: leaving the tab counts as an interruption
  useEffect(() => {
    if (!session || challenge?.id !== "oneshot" || result) return;
    const onHide = () => {
      setResult({ success: false, message: "Interrupted — you left the page." });
    };
    const onVis = () => {
      if (document.hidden) onHide();
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("blur", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("blur", onHide);
    };
  }, [session, challenge, result]);

  const reset = () => {
    setChallenge(null);
    setDuration(null);
    setCustomMin("");
    setTaskId("");
    setSession(null);
    setResult(null);
    setElapsed(0);
    setComboDone([]);
    setStepNote("");
  };

  const start = () => {
    setSession({
      start: Date.now(),
      durationSec: duration ? duration * 60 : null,
    });
  };

  const remaining = session?.durationSec
    ? Math.max(0, session.durationSec - elapsed)
    : null;

  /* ---------- session view ---------- */
  if (session) {
    return (
      <div className="py-8 px-4">
        <div className="mx-auto max-w-md px-4 mb-4">
          <Link
            to={backTo}
            className="text-sm page-link"
          >
            ← Back
          </Link>
        </div>
        <PageTitle emoji={challenge.emoji} className="mb-6">
          {challenge.title}
        </PageTitle>
        <div className="card mx-auto max-w-md p-8 text-center flex flex-col gap-4">
          {challenge.mode === "countdown" && (
            <div className="text-4xl font-bold text-main tabular-nums">
              {formatTime(remaining ?? 0)}
            </div>
          )}
          {challenge.mode === "countup" && (
            <div className="text-2xl font-bold text-main tabular-nums">
              {formatTime(elapsed)} elapsed
            </div>
          )}

          {result ? (
            <>
              <p
                className={`font-bold ${result.success ? "text-green-600" : "text-soft"}`}
              >
                {result.message}
              </p>
              <button className="button px-4 py-2 rounded" onClick={reset}>
                Back to challenges
              </button>
            </>
          ) : (
            <>
              {challenge.id === "combo" && (
                <>
                  <p className="text-sm text-soft">
                    Check off 3 tasks in a row — {comboDone.length}/3 done
                  </p>
                  {comboDone.length > 0 && (
                    <ul className="text-left flex flex-col gap-2">
                      {comboDone.map((id) => {
                        const t = tasks.find((x) => x.id === id);
                        return (
                          <li
                            key={id}
                            className="pill px-3 py-2 flex justify-between"
                          >
                            <span className="line-through text-faint">
                              {t?.text ?? "Task"}
                            </span>
                            <button
                              className="text-sm text-soft underline"
                              onClick={() =>
                                setComboDone(comboDone.filter((c) => c !== id))
                              }
                            >
                              undo
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  {activeTasks
                    .filter((t) => !comboDone.includes(t.id))
                    .slice(0, 5)
                    .map((t) => (
                      <button
                        key={t.id}
                        className="pill px-3 py-2 text-left"
                        onClick={() => {
                          const next = [...comboDone, t.id];
                          setComboDone(next);
                          if (next.length >= 3) {
                            finish(true, {
                              message: "Combo complete — 3 in a row!",
                            });
                          }
                        }}
                      >
                        + {t.text}
                      </button>
                    ))}
                </>
              )}

              {challenge.id === "smalleststep" && (
                <>
                  <textarea
                    value={stepNote}
                    onChange={(e) => setStepNote(e.target.value)}
                    placeholder="What small step did you take?"
                    className="border rounded px-3 py-2 text-sm w-full"
                    rows={3}
                  />
                  <button
                    className="button px-4 py-2 rounded"
                    disabled={!stepNote.trim()}
                    onClick={() =>
                      finish(true, { message: "Progress logged. Small steps count." })
                    }
                  >
                    Log progress
                  </button>
                </>
              )}

              {challenge.mode === "countup" && (
                <button
                  className="button px-4 py-2 rounded"
                  onClick={() => finish(true)}
                >
                  Done!
                </button>
              )}
              <button
                className="text-sm text-soft underline"
                onClick={() =>
                  setResult({ success: false, message: "Challenge abandoned." })
                }
              >
                Give up
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  /* ---------- configure view ---------- */
  if (challenge) {
    return (
      <div className="py-8 px-4">
        <PageTitle emoji={challenge.emoji} className="mb-6">
          {challenge.title}
        </PageTitle>
        <div className="card mx-auto max-w-md p-8 flex flex-col gap-4">
          <p className="text-soft text-sm text-center">{challenge.desc}</p>

          {challenge.mode === "countdown" && (
            <div>
              <p className="font-bold text-main mb-2">How long?</p>
              <div className="flex gap-2 flex-wrap">
                {DURATIONS.map((m) => (
                  <button
                    key={m}
                    onClick={() => {
                      setDuration(m);
                      setCustomMin("");
                    }}
                    className={`px-3 py-1.5 rounded-full text-sm border cursor-pointer ${
                      duration === m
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
                  value={customMin}
                  placeholder="Custom"
                  onChange={(e) => {
                    setCustomMin(e.target.value);
                    const v = parseInt(e.target.value, 10);
                    setDuration(v > 0 ? v : null);
                  }}
                  className="border rounded px-2 py-1 text-sm w-24"
                />
              </div>
            </div>
          )}

          {challenge.id === "beatyourself" && best.beatyourself && (
            <p className="text-sm text-soft text-center">
              Your best: {formatTime(best.beatyourself)}
            </p>
          )}

          {challenge.mode === "countup" && (
            <select
              value={taskId}
              onChange={(e) => setTaskId(e.target.value)}
              className="border rounded px-2 py-1.5 text-sm"
            >
              <option value="">Pick a task (optional)</option>
              {activeTasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.text}
                </option>
              ))}
            </select>
          )}

          <div className="flex gap-2 justify-center">
            <button
              className="button px-4 py-2 rounded"
              disabled={challenge.mode === "countdown" && !duration}
              onClick={start}
            >
              Start
            </button>
            <button className="text-sm text-soft underline" onClick={reset}>
              Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ---------- picker view ---------- */
  return (
    <div className="py-8 px-4">
      <div className="mx-auto max-w-3xl px-6 mb-4">
        <Link
          to={backTo}
          className="text-sm page-link"
        >
          ← Back
        </Link>
      </div>
      <PageTitle subtitle="Pick one — small, timed, done.">
        Choose a challenge
      </PageTitle>
      <div className="mx-auto max-w-3xl grid grid-cols-1 sm:grid-cols-2 gap-4 px-6">
        {CHALLENGES.map((c) => (
          <button
            key={c.id}
            onClick={() => setChallenge(c)}
            className="card p-5 flex items-center gap-4 text-left transition-transform hover:-translate-y-0.5 hover:shadow-lg cursor-pointer"
          >
            <span className="text-3xl">{c.emoji}</span>
            <div>
              <h2 className="font-bold text-main">{c.title}</h2>
              <p className="text-sm text-soft">{c.desc}</p>
              {best[c.id] && (
                <p className="text-xs text-faint mt-1">
                  Best: {formatTime(best[c.id])}
                </p>
              )}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
