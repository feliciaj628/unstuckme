// today's rounds of a finished task: when each was logged, minutes worked
// (editable, for when you kept going past the timer), and × to undo one.
// timed tasks always offer minutes; others only once a round has some
export default function RoundsEditor({ rounds, timed, onMinutes, onRemove }) {
  const time = (iso) =>
    new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return (
    <div className="flex flex-col gap-1">
      <p className="text-xs font-semibold text-soft">
        {rounds.length > 1 ? `Today's rounds (${rounds.length})` : "Today"}
      </p>
      {rounds.map((entry, i) => (
        <div key={entry.id} className="flex items-center gap-2 text-xs text-soft">
          <span className="w-24 shrink-0">
            {rounds.length > 1 ? `Round ${i + 1} · ` : ""}
            {time(entry.at)}
          </span>
          {(timed || entry.minutes != null) && (
            <label className="flex items-center gap-1">
              <input
                type="number"
                min="0"
                max="720"
                inputMode="numeric"
                aria-label={`Minutes worked in round ${i + 1}`}
                value={entry.minutes ?? ""}
                placeholder="0"
                onChange={(e) => {
                  const n = parseInt(e.target.value, 10);
                  onMinutes(
                    entry.id,
                    Number.isNaN(n) ? null : Math.min(720, Math.max(0, n)),
                  );
                }}
                className="field w-16 text-xs py-0.5"
              />
              min worked
            </label>
          )}
          {onRemove && (
            <button
              type="button"
              onClick={() => onRemove(entry.id)}
              title={rounds.length > 1 ? "Remove this round" : "Undo: mark not done"}
              aria-label={`Remove round ${i + 1}`}
              className="text-soft hover-danger cursor-pointer px-1"
            >
              ×
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
