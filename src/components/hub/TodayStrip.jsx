import { useState } from "react";
import { todayLabel, DAY_LABELS } from "../../utils/TaskConstants";
import { useCategories } from "../../providers/categories";
import {
  ENERGY_LEVELS,
  loadTodayEnergy,
  saveTodayEnergy,
} from "../../utils/energy";

// slim stat bar: energy check-in, today's count and a 7-day sparkline -
// clicking a segment expands its detail (energy picker, chips for today, a
// Mon→Sun chart for the week).
// the streak segment used to lead this bar; it's parked in ./Streak.jsx
export default function TodayStrip({ progress }) {
  const [open, setOpen] = useState(null); // "energy" | "today" | "week" | null
  const [energy, setEnergy] = useState(loadTodayEnergy);
  const { emojiFor } = useCategories();

  // picking the current level again clears it
  const pickEnergy = (level) => {
    const next = energy?.id === level.id ? null : level;
    saveTodayEnergy(next?.id ?? null);
    setEnergy(next);
  };

  const today = todayLabel();
  const todayCounts = progress.days[today] || {};
  const todayTotal = Object.values(todayCounts).reduce((s, n) => s + n, 0);

  // the week resets on Monday, so show it Mon→Sun (Sunday is the last day,
  // not the first)
  const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];
  const week = WEEK_ORDER.map((i) => {
    const label = DAY_LABELS[i];
    return {
      label,
      total: Object.values(progress.days[label] || {}).reduce(
        (s, n) => s + n,
        0,
      ),
      isToday: label === today,
    };
  });
  const maxDay = Math.max(...week.map((d) => d.total), 1);

  const seg = (key) =>
    `flex items-center gap-2 cursor-pointer rounded-md px-2 py-1 transition-colors ${
      open === key ? "pill" : "hover:pill"
    }`;

  return (
    <div className="card px-5 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
      <button
        type="button"
        onClick={() => setOpen(open === "energy" ? null : "energy")}
        className={seg("energy")}
        aria-expanded={open === "energy"}
      >
        {energy ? (
          <>
            <span aria-hidden="true">{energy.icon}</span>
            <span className="font-semibold text-main">
              {energy.id === "empty" ? energy.label : `${energy.label} energy`}
            </span>
          </>
        ) : (
          <>
            <span aria-hidden="true">🔋</span>
            <span className="text-soft">How's your energy?</span>
          </>
        )}
      </button>
      <span className="text-faint">·</span>
      <button
        type="button"
        onClick={() => setOpen(open === "today" ? null : "today")}
        className={seg("today")}
      >
        <span className="font-semibold text-main">{todayTotal} done today</span>
      </button>
      <span className="text-faint">·</span>
      <button
        type="button"
        onClick={() => setOpen(open === "week" ? null : "week")}
        className={`${seg("week")} gap-1`}
        title="This week"
      >
        {/* bars stand on a shared baseline */}
        <span className="flex items-end gap-1 h-4">
          {week.map((d) => (
            <span
              key={d.label}
              className={`w-2 rounded-sm ${d.isToday ? "bg-(--btn-bottom)" : "bg-(--field-border-lite)"}`}
              style={{ height: `${4 + (d.total / maxDay) * 12}px` }}
            />
          ))}
        </span>
        <span className="text-xs text-soft ml-1">this week</span>
      </button>

      {open === "energy" && (
        <div className="w-full pt-1 flex flex-col gap-2">
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Energy today">
            {ENERGY_LEVELS.map((level) => {
              const selected = energy?.id === level.id;
              return (
                <button
                  key={level.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => pickEnergy(level)}
                  className={`text-xs rounded-full px-3 py-1 cursor-pointer transition-colors ${
                    selected
                      ? "pill font-semibold text-main shadow-sm"
                      : "chip text-soft hover:text-main"
                  }`}
                >
                  {level.icon} {level.label}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-soft">
            {energy
              ? energy.note
              : "Just a check-in for today. No right answer."}
          </p>
        </div>
      )}
      {open === "today" && (
        <div className="w-full pt-1 flex flex-wrap gap-2">
          {Object.entries(todayCounts).map(([cat, n]) => (
            <span key={cat} className="text-xs chip rounded-full px-2 py-0.5">
              {emojiFor(cat)} {cat}: {n}
            </span>
          ))}
          {todayTotal === 0 && (
            <span className="text-xs text-soft italic">
              Nothing completed yet.
            </span>
          )}
        </div>
      )}
      {open === "week" && (
        // one compact row: the sparkline above already shows the shape of
        // the week, so this only adds the day names and exact counts
        <div className="w-full pt-1 grid grid-cols-7 gap-1 max-w-sm">
          {week.map((d) => (
            <span
              key={d.label}
              title={`${d.label}: ${d.total} done`}
              className={`flex items-baseline justify-center gap-1 rounded-md px-1 py-0.5 text-xs ${d.isToday ? "pill font-semibold text-main" : "text-soft"}`}
            >
              {d.label}
              <span
                className={`tabular-nums ${d.total ? "font-semibold text-main" : "text-faint"}`}
              >
                {d.total}
              </span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
