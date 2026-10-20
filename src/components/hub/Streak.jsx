// PARKED — not imported anywhere. The streak was removed from the Hub stats
// bar (TodayStrip) but kept here and in ./useStreak.js, working, in case it
// comes back.
//
// To re-add it to TodayStrip:
//   import { useStreak } from "./useStreak";
//   import { StreakButton, StreakDetail } from "./Streak";
//   const doneToday = todayTotal > 0;
//   const streak = useStreak(doneToday);
//   // first in the bar, followed by <span className="text-faint">·</span>:
//   <StreakButton streak={streak} doneToday={doneToday}
//     className={seg("streak")}
//     onClick={() => setOpen(open === "streak" ? null : "streak")} />
//   // with the other expanded panels:
//   {open === "streak" && <StreakDetail streak={streak} doneToday={doneToday} />}
// and add "streak" back to the Calm "hideStats" description in lib/themes.js.
//
// Its data is still recorded: App.jsx keeps writing the per-date
// "dayCompletions" history to localStorage, so a re-added streak picks up
// with the real history. The --done / --paused colors it uses are still
// defined in App.css.
import Popover from "../ui/Popover";
import { localDateKey as dateKey } from "../../utils/dates";
import { MAX_PAUSE_DAYS, shiftDays } from "./useStreak";

export function StreakButton({ streak, doneToday, className, onClick }) {
  return (
    <button type="button" onClick={onClick} className={className}>
      <span>🔥</span>
      <span className="font-semibold text-main">{streak.count}-day streak</span>
      {doneToday && (
        <span className="text-xs rounded-full px-2 py-0.5 text-(--done) bg-(--chip-bg)">
          ✓ today
        </span>
      )}
      {streak.paused && (
        <span
          className="text-xs rounded-full px-2 py-0.5 text-(--paused) bg-(--chip-bg)"
          title={
            streak.lastChance
              ? "Last paused day — finish a goal today to keep the streak"
              : "Streak paused — finish a goal to pick it back up"
          }
        >
          ⏸ paused
        </span>
      )}
    </button>
  );
}

// expanded panel: last 14 days as dots, pause note, and an explainer
export function StreakDetail({ streak, doneToday }) {
  const { now, didOn, pausedKeys, paused, lastChance } = streak;
  return (
    <div className="w-full pt-1 flex flex-wrap items-center gap-x-3 gap-y-2">
      <div
        className="flex items-center gap-1"
        title="Recent days — accent = goal completed, muted = paused"
      >
        {Array.from({ length: 14 }, (_, i) => {
          const d = shiftDays(now, -(13 - i));
          const key = dateKey(d);
          const isToday = 13 - i === 0;
          const done = isToday ? doneToday : didOn(key);
          const wasPaused = !done && pausedKeys.has(key);
          return (
            <span
              key={i}
              title={`${d.toLocaleDateString()}${wasPaused ? " (paused)" : ""}`}
              className={`w-2.5 h-2.5 rounded-full ${done ? "bg-(--done)" : wasPaused ? "bg-(--paused)" : "pill"}`}
            />
          );
        })}
        <span className="text-xs text-soft ml-2">last 14 days</span>
      </div>
      {paused && (
        <span className="text-xs text-soft">
          {lastChance
            ? "Paused — today's the last day to keep it going"
            : "Paused — finish a goal to pick it back up"}
        </span>
      )}
      <Popover
        button={({ toggle }) => (
          <button
            type="button"
            onClick={toggle}
            title="How streaks work"
            aria-label="How streaks work"
            className="text-faint hover:text-soft cursor-pointer text-xs leading-none"
          >
            ⓘ
          </button>
        )}
        panelClassName="w-56"
      >
        <p className="text-xs text-soft">
          Missed days pause your streak for up to {MAX_PAUSE_DAYS} days.
        </p>
      </Popover>
    </div>
  );
}
