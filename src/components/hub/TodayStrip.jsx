import { useState } from "react";
import { todayLabel, DAY_LABELS } from "../../utils/TaskConstants";
import { useCategories } from "../../providers/categories";
import {
  ENERGY_LEVELS,
  loadTodayEnergy,
  saveTodayEnergy,
} from "../../utils/energy";
import { usePrefs } from "../../providers/prefs";
import {
  MIGRAINE_LEVELS,
  MIGRAINE_SYMPTOMS,
  loadTodayMigraine,
  saveTodayMigraine,
} from "../../utils/migraine";
import { MOOD_LEVELS, loadTodayMood, saveTodayMood } from "../../utils/mood";

// slim stat bar: energy check-in, today's count and a 7-day sparkline -
// clicking a segment expands its detail (energy picker, chips for today, a
// Mon→Sun chart for the week).
// the streak segment used to lead this bar; it's parked in ./Streak.jsx
export default function TodayStrip({ progress }) {
  const [open, setOpen] = useState(null); // "energy" | "mood" | "migraine" | "today" | "week" | null
  const [energy, setEnergy] = useState(loadTodayEnergy);
  const prefs = usePrefs();
  const { emojiFor } = useCategories();
  const [migraine, setMigraine] = useState(loadTodayMigraine);
  const [mood, setMood] = useState(loadTodayMood);
  // picking the current mood again clears it
  const pickMood = (level) => {
    const next = mood?.id === level.id ? null : level;
    saveTodayMood(next?.id ?? null);
    setMood(next);
  };

  const saveMigraine = (next) => {
    saveTodayMigraine(next);
    setMigraine(next);
  };
  // picking the current level again clears today's answer
  const pickMigraineLevel = (level) => {
    if (migraine?.level === level) return saveMigraine(null);
    saveMigraine({
      level,
      symptoms: level === "none" ? [] : (migraine?.symptoms ?? []),
    });
  };
  const toggleSymptom = (id) => {
    const has = migraine.symptoms.includes(id);
    saveMigraine({
      ...migraine,
      symptoms: has
        ? migraine.symptoms.filter((s) => s !== id)
        : [...migraine.symptoms, id],
    });
  };
  const migraineLevel = MIGRAINE_LEVELS.find((l) => l.id === migraine?.level);
  const hasMigraine = !!migraine && migraine.level !== "none";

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
      {/* check-ins on the left, stats on the right; each group wraps as a
          unit, so turning on more check-ins never strands a separator or
          splits the stats across lines */}
      <div className="flex flex-wrap items-center gap-x-1 gap-y-1">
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
                {energy.id === "empty"
                  ? energy.label
                  : `${energy.label} energy`}
              </span>
            </>
          ) : (
            <>
              <span aria-hidden="true">🔋</span>
              <span className="text-soft">How's your energy?</span>
            </>
          )}
        </button>
        {prefs.moodCheck && (
          <>
            <button
              type="button"
              onClick={() => setOpen(open === "mood" ? null : "mood")}
              className={seg("mood")}
              aria-expanded={open === "mood"}
            >
              <span aria-hidden="true">{mood ? mood.icon : "💭"}</span>
              {mood ? (
                <span className="font-semibold text-main">
                  Feeling {mood.label.toLowerCase()}
                </span>
              ) : (
                <span className="text-soft">How are you feeling?</span>
              )}
            </button>
          </>
        )}
        {prefs.migraineCheck && (
          <>
            <button
              type="button"
              onClick={() => setOpen(open === "migraine" ? null : "migraine")}
              className={seg("migraine")}
              aria-expanded={open === "migraine"}
            >
              <span aria-hidden="true">🌙</span>
              {migraineLevel ? (
                <span className="font-semibold text-main">
                  {migraineLevel.id === "none"
                    ? "No migraine today"
                    : `${migraineLevel.label} migraine`}
                </span>
              ) : (
                <span className="text-soft">Migraine check</span>
              )}
            </button>
          </>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-x-1 gap-y-1 ml-auto">
        <button
          type="button"
          onClick={() => setOpen(open === "today" ? null : "today")}
          className={seg("today")}
        >
          <span className="font-semibold text-main">
            {todayTotal} done today
          </span>
        </button>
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
      </div>

      {open === "mood" && (
        <div className="w-full pt-1 flex flex-col gap-2">
          <div
            className="flex flex-wrap gap-1.5"
            role="radiogroup"
            aria-label="Mood today"
          >
            {MOOD_LEVELS.map((level) => {
              const selected = mood?.id === level.id;
              return (
                <button
                  key={level.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => pickMood(level)}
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
            {mood
              ? mood.note
              : "Just a check-in for today. Tap your answer again to clear it."}
          </p>
        </div>
      )}
      {open === "migraine" && (
        <div className="w-full pt-1 flex flex-col gap-2">
          <div
            className="flex flex-wrap gap-1.5"
            role="radiogroup"
            aria-label="Migraine today"
          >
            {MIGRAINE_LEVELS.map((level) => {
              const selected = migraine?.level === level.id;
              return (
                <button
                  key={level.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => pickMigraineLevel(level.id)}
                  className={`text-xs rounded-full px-3 py-1 cursor-pointer transition-colors ${
                    selected
                      ? "pill font-semibold text-main shadow-sm"
                      : "chip text-soft hover:text-main"
                  }`}
                >
                  {level.label}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-soft">
            {migraineLevel
              ? migraineLevel.note
              : "Just a check-in for today. Tap your answer again to clear it."}
          </p>
          {hasMigraine && (
            <>
              <p className="text-xs font-semibold text-soft">
                Symptoms (optional)
              </p>
              <div
                className="flex flex-wrap gap-1.5"
                role="group"
                aria-label="Migraine symptoms"
              >
                {MIGRAINE_SYMPTOMS.map((s) => {
                  const on = migraine.symptoms.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleSymptom(s.id)}
                      className={`text-xs rounded-full px-3 py-1 cursor-pointer transition-colors ${
                        on
                          ? "pill font-semibold text-main shadow-sm"
                          : "chip text-soft hover:text-main"
                      }`}
                    >
                      {on ? "✓ " : ""}
                      {s.label}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}
      {open === "energy" && (
        <div className="w-full pt-1 flex flex-col gap-2">
          <div
            className="flex flex-wrap gap-1.5"
            role="radiogroup"
            aria-label="Energy today"
          >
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
