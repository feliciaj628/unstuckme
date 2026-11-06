import { useCallback, useEffect, useState } from "react";
import { useCalm } from "../providers/calm";
import { usePrefs } from "../providers/prefs";
import { celebrate } from "../utils/celebrate";
import { Link, useLocation } from "react-router-dom";
import PageTitle from "../components/ui/PageTitle";
import { clock, useTitleTimer } from "../utils/useTitleTimer";
import LightningRound from "../components/play/LightningRound";
import TimerRing from "../components/ui/TimerRing";
import {
  BEST_KEY,
  CHALLENGES,
  HISTORY_KEY,
  formatTime,
  loadBest,
  loadHistory,
} from "../components/challenges/challengeData";
import ChallengePicker from "../components/challenges/ChallengePicker";
import ChallengeSetup from "../components/challenges/ChallengeSetup";
import ComboChallenge from "../components/challenges/ComboChallenge";
import SmallestStepChallenge from "../components/challenges/SmallestStepChallenge";

export default function Challenges({ tasks = [], setTasks, setProgress }) {
  const { state } = useLocation();
  // a pinned challenge on the Hub links here with { pick: id } and opens
  // straight into that challenge's setup
  const [challenge, setChallenge] = useState(
    () => CHALLENGES.find((c) => c.id === state?.pick) ?? null,
  );
  const [duration, setDuration] = useState(null); // minutes, null until picked
  const [customMin, setCustomMin] = useState("");
  const [taskId, setTaskId] = useState("");
  const [session, setSession] = useState(null); // {start, durationSec}
  const calm = useCalm();
  const prefs = usePrefs();
  const [result, setResult] = useState(null); // {success, message}
  const [elapsed, setElapsed] = useState(0);
  const [comboDone, setComboDone] = useState([]);
  const [stepNote, setStepNote] = useState("");
  const [best, setBest] = useState(loadBest);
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

  // keep the running timer visible in the tab title: time left for
  // countdown challenges, time so far for count-up ones
  const timing = session && !result ? challenge?.mode : null;
  useTitleTimer(
    timing === "countdown"
      ? `${clock(session.durationSec - elapsed)} left`
      : timing === "countup"
        ? clock(elapsed)
        : null,
  );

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
      if (success) celebrate({ calm, prefs });

      if (challenge.id === "beatyourself" && success) {
        const prev = best.beatyourself;
        const beat = !prev || secs < prev;
        setResult({
          success: beat,
          message: beat
            ? `New best: ${formatTime(secs)}!`
            : `${formatTime(secs)}. Didn't beat ${formatTime(prev)}.`,
        });
      } else {
        setResult({
          success,
          message: success ? "Challenge complete!" : "Failed.",
          ...extra,
        });
      }
    },
    [challenge, session, elapsed, best, calm, prefs],
  );

  // countdown (endurance): reaching zero = success
  useEffect(() => {
    if (!session?.durationSec || result) return;
    const t = setTimeout(() => {
      finish(true, { message: "You made it, time's up!" }, session.durationSec);
    }, session.durationSec * 1000);
    return () => clearTimeout(t);
  }, [session, result, finish]);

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
          <Link to={backTo} className="text-sm page-link">
            ← Back
          </Link>
        </div>
        <PageTitle emoji={challenge.emoji} className="mb-6">
          {challenge.title}
        </PageTitle>
        <div className="card mx-auto max-w-md p-8 text-center flex flex-col gap-4">
          {challenge.mode === "countdown" && (
            <div className="flex justify-center">
              <TimerRing
                left={remaining ?? 0}
                total={session.durationSec}
                size={168}
              >
                <span className="text-4xl font-bold text-main tabular-nums">
                  {formatTime(remaining ?? 0)}
                </span>
              </TimerRing>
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
                className={`font-bold ${result.success ? "text-success" : "text-soft"}`}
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
                <ComboChallenge
                  tasks={tasks}
                  activeTasks={activeTasks}
                  comboDone={comboDone}
                  setComboDone={setComboDone}
                  finish={finish}
                />
              )}

              {challenge.id === "smalleststep" && (
                <SmallestStepChallenge
                  stepNote={stepNote}
                  setStepNote={setStepNote}
                  finish={finish}
                />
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
  /* ---------- lightning round: runs its own setup/round/result ---------- */
  if (challenge?.id === "lightning") {
    return (
      <div className="py-8 px-4">
        <PageTitle emoji={challenge.emoji} className="mb-6">
          {challenge.title}
        </PageTitle>
        <LightningRound
          tasks={tasks}
          setTasks={setTasks}
          setProgress={setProgress}
          onExit={reset}
        />
      </div>
    );
  }

  if (challenge) {
    return (
      <ChallengeSetup
        challenge={challenge}
        duration={duration}
        setDuration={setDuration}
        customMin={customMin}
        setCustomMin={setCustomMin}
        taskId={taskId}
        setTaskId={setTaskId}
        activeTasks={activeTasks}
        best={best}
        onStart={start}
        onBack={reset}
      />
    );
  }

  /* ---------- picker view ---------- */
  return <ChallengePicker backTo={backTo} best={best} onPick={setChallenge} />;
}
