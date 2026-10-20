import PageTitle from "../components/ui/PageTitle";
import { useCategories } from "../providers/categories";
import {
  CATEGORY_COLORS,
  DAY_LABELS,
  todayLabel,
} from "../utils/TaskConstants";

// the week resets on Monday, so it runs Mon→Sun
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

const sum = (counts = {}) => Object.values(counts).reduce((s, n) => s + n, 0);

// user's category order, not ranked by count; categories that were renamed
// or removed since still count and go last. zero counts never get a chip
function orderedCategories(counts, categories) {
  return [
    ...categories.filter((c) => counts[c] > 0),
    ...Object.keys(counts).filter((c) => counts[c] > 0 && !categories.includes(c)),
  ];
}

function StatCard({ icon, label, total, noun, empty, counts }) {
  const { categories, emojiFor } = useCategories();
  return (
    <section className="card p-6">
      <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-soft">
        <span aria-hidden="true">{icon}</span>
        {label}
      </h2>
      {total > 0 ? (
        <>
          <p className="mt-3 flex items-baseline gap-2 text-main">
            <span className="title-font text-5xl leading-none">{total}</span>
            <span className="text-soft">
              {total === 1 ? "thing" : "things"} {noun}
            </span>
          </p>
          <div className="flex flex-wrap gap-2 mt-4">
            {orderedCategories(counts, categories).map((category) => (
              <span
                key={category}
                className="text-sm chip rounded-full px-2.5 py-1"
              >
                {emojiFor(category)} {category}
                <span className="font-semibold text-main ml-1.5">
                  {counts[category]}
                </span>
              </span>
            ))}
          </div>
        </>
      ) : (
        <p className="mt-3 text-soft italic">{empty}</p>
      )}
    </section>
  );
}

// low-pressure by design: only what got done is shown — no targets,
// comparisons, percentages, or zero counts for untouched categories
export default function Progress({ progress }) {
  const { emojiFor } = useCategories();
  const today = todayLabel();

  const weekCounts = {};
  for (const counts of Object.values(progress.days)) {
    for (const [category, n] of Object.entries(counts)) {
      weekCounts[category] = (weekCounts[category] || 0) + n;
    }
  }

  // weekKey is this week's Monday as a local YYYY-MM-DD
  const [y, m, d] = progress.weekKey.split("-").map(Number);
  const todayIndex = WEEK_ORDER.indexOf(new Date().getDay());
  const days = WEEK_ORDER.map((dayNum, i) => {
    const label = DAY_LABELS[dayNum];
    const counts = progress.days[label] || {};
    return {
      label,
      date: new Date(y, m - 1, d + i).getDate(),
      counts,
      total: sum(counts),
      isToday: label === today,
      // days still ahead aren't "empty", they just haven't happened yet
      isFuture: i > todayIndex,
    };
  });

  return (
    <div className="py-8 px-4">
      <PageTitle subtitle="A gentle look at what you've gotten done.">
        Progress
      </PageTitle>

      {/* stat cards stack on the left, the day-by-day list fills the right */}
      <div className="mx-auto max-w-6xl grid gap-6 px-4 lg:grid-cols-3 lg:items-start">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-1">
          <StatCard
            icon="☀️"
            label="Today"
            total={days[todayIndex].total}
            noun="done today"
            empty="Nothing yet, and that's okay."
            counts={days[todayIndex].counts}
          />
          <StatCard
            icon="🌿"
            label="This week"
            total={sum(weekCounts)}
            noun="done this week 🎉"
            empty="Fresh week. Anything counts."
            counts={weekCounts}
          />
        </div>

        <section className="card p-6 lg:col-span-2">
          <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-soft mb-3">
            <span aria-hidden="true">🗓️</span>
            Day by day
          </h2>
          <ul className="flex flex-col gap-1">
            {days.map((day) => (
              <li
                key={day.label}
                className={`grid grid-cols-[3.5rem_2rem_minmax(0,1fr)] items-center gap-3 rounded-xl px-3 py-2.5 ${
                  day.isToday ? "pill shadow-sm" : ""
                } ${day.isFuture ? "opacity-50" : ""}`}
              >
                <span className="flex flex-col leading-tight">
                  <span
                    className={`text-sm ${day.isToday ? "font-semibold text-main" : "text-soft"}`}
                  >
                    {day.label}
                  </span>
                  <span className="text-xs text-faint tabular-nums">
                    {day.isToday ? "today" : day.date}
                  </span>
                </span>
                <span
                  className={`text-right tabular-nums ${
                    day.total > 0 ? "text-lg font-semibold text-main" : "text-faint"
                  }`}
                >
                  {day.total > 0 ? day.total : day.isFuture ? "" : "·"}
                </span>
                <span className="flex flex-wrap gap-1.5">
                  {Object.entries(day.counts).map(([category, count]) => (
                    <span
                      key={category}
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${CATEGORY_COLORS[category] || "chip text-soft"}`}
                      title={`${category}: ${count}`}
                    >
                      {emojiFor(category)}
                      {count > 1 && <span className="font-bold">×{count}</span>}
                    </span>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
