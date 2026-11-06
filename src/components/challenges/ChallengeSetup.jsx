import PageTitle from "../ui/PageTitle";
import { DURATIONS, formatTime } from "./challengeData";

// configure view: pick a duration / task before starting
export default function ChallengeSetup({
  challenge,
  duration,
  setDuration,
  customMin,
  setCustomMin,
  taskId,
  setTaskId,
  activeTasks,
  best,
  onStart,
  onBack,
}) {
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
            onClick={onStart}
          >
            Start
          </button>
          <button className="text-sm text-soft underline" onClick={onBack}>
            Back
          </button>
        </div>
      </div>
    </div>
  );
}
