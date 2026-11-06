import { useRef, useState } from "react";
import Popover from "../ui/Popover";
import { useCategories } from "../../providers/categories";
import { useCalm, prefersReducedMotion } from "../../providers/calm";
import { usePrefs } from "../../providers/prefs";
import { celebrate } from "../../utils/celebrate";
import { newId } from "../../utils/ids";

// base pastels get tinted toward the theme accent so the wheel
// harmonizes with whichever palette is active
const BASE_SEGMENTS = [
  "#93c5fd", // blue-300
  "#86efac", // green-300
  "#fde68a", // amber-200
  "#d8b4fe", // purple-300
  "#fda4af", // rose-300
  "#7dd3fc", // sky-300
  "#fdba74", // orange-300
  "#a5b4fc", // indigo-300
];
const THEME_TINT = 0.3; // fraction of theme accent mixed in
const SEGMENT_COLORS = BASE_SEGMENTS.map(
  (c) =>
    `color-mix(in srgb, ${c} ${(1 - THEME_TINT) * 100}%, var(--btn-bottom))`,
);

// kept outside render scope: event handlers use randomness freely
const rand = () => Math.random();

const SPIN_SECONDS = 4;
const MIN_TURNS = 5;
const WEIGHTS = [1, 2, 3, 4, 5];

function segmentPath(cx, cy, r, startAngle, endAngle) {
  const rad = (a) => (a * Math.PI) / 180;
  const x1 = cx + r * Math.cos(rad(startAngle));
  const y1 = cy + r * Math.sin(rad(startAngle));
  const x2 = cx + r * Math.cos(rad(endAngle));
  const y2 = cy + r * Math.sin(rad(endAngle));
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
}

export default function TaskWheel({ tasks = [], projects = [] }) {
  const [entries, setEntries] = useState([]); // { id, text, weight }
  const [newEntryText, setNewEntryText] = useState("");
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState(null);
  const calm = useCalm();
  const prefs = usePrefs();
  const { emojiFor } = useCategories();
  const spinTimer = useRef(null);

  const totalWeight = entries.reduce((sum, e) => sum + e.weight, 0);

  // segment angles, clockwise from top
  const prefixSums = entries.map((_, i) =>
    entries.slice(0, i).reduce((s, e) => s + e.weight, 0),
  );
  const segments = entries.map((entry, i) => ({
    entry,
    start: -90 + (prefixSums[i] / totalWeight) * 360,
    end: -90 + ((prefixSums[i] + entry.weight) / totalWeight) * 360,
    color: SEGMENT_COLORS[i % SEGMENT_COLORS.length],
  }));

  const importTask = (text) => {
    setEntries((prev) =>
      prev.some((e) => e.text === text)
        ? prev
        : [...prev, { id: newId(), text, weight: 1 }],
    );
  };

  const addEntry = () => {
    const text = newEntryText.trim();
    if (!text) return;
    importTask(text);
    setNewEntryText("");
  };

  const removeEntry = (id) => {
    setEntries((prev) => prev.filter((e) => e.id !== id));
  };

  const setWeight = (id, weight) => {
    setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, weight } : e)));
  };

  const spin = () => {
    if (spinning || entries.length === 0 || winner) return;
    setWinner(null);

    // pick winner by weight
    let roll = rand() * totalWeight;
    let picked = segments[segments.length - 1];
    for (const seg of segments) {
      roll -= seg.entry.weight;
      if (roll <= 0) {
        picked = seg;
        break;
      }
    }

    const pickedText = picked.entry.text;
    const cheer = () =>
      celebrate(
        { calm, prefs },
        { particleCount: 90, spread: 100, startVelocity: 35, origin: { y: 0.45 } },
      );

    // reduce motion: skip the spin entirely, show the result right away
    if (prefersReducedMotion(calm)) {
      setWinner(pickedText);
      return;
    }

    setSpinning(true);
    // land the pointer (at SVG angle -90) on a random point inside the
    // winner's segment: a wheel point at native angle θ is under the
    // pointer when θ + rotation ≡ -90 (mod 360)
    const margin = Math.min(3, (picked.end - picked.start) * 0.2);
    const target =
      picked.start + margin + rand() * (picked.end - picked.start - 2 * margin);
    const delta = (((-90 - target - rotation) % 360) + 360) % 360;
    const finalRotation = rotation + delta + MIN_TURNS * 360;
    setRotation(finalRotation);

    clearTimeout(spinTimer.current);
    spinTimer.current = setTimeout(() => {
      setSpinning(false);
      setWinner(pickedText);
      cheer();
    }, SPIN_SECONDS * 1000);
  };
  const activeTasks = tasks.filter((t) => !t.done);
  const importSources = [
    { label: "Current Goals", tasks: activeTasks },
    ...projects.map((p) => ({
      label: p.name,
      tasks: p.tasks.filter((t) => !t.done),
    })),
  ];

  const onWheel = (text) => entries.some((e) => e.text === text);

  return (
    <div className="mx-auto max-w-xl card p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-bold text-lg text-main">Task Wheel</h2>
        <Popover
          align="right"
          panelClassName="w-64 max-h-72 overflow-y-auto"
          button={({ toggle }) => (
            <button
              type="button"
              onClick={toggle}
              className="button px-3 py-1 rounded text-sm cursor-pointer"
            >
              Import
            </button>
          )}
        >
          {importSources.every((s) => s.tasks.length === 0) ? (
            <p className="text-sm text-soft italic">No tasks to import.</p>
          ) : (
            importSources.map((source) => (
              <div key={source.label} className="mb-2 last:mb-0">
                <p className="text-xs font-semibold text-soft mb-1">
                  {source.label}
                </p>
                {source.tasks.map((task) => {
                  const imported = onWheel(task.text);
                  return (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => importTask(task.text)}
                      disabled={imported}
                      className={`w-full text-left text-sm rounded px-2 py-1 flex items-center gap-1.5 ${
                        imported
                          ? "text-faint cursor-default"
                          : "pill-hover cursor-pointer"
                      }`}
                    >
                      <span>{task.category ? emojiFor(task.category) : ""}</span>
                      <span className="flex-1 truncate">{task.text}</span>
                      {imported && (
                        <span className="text-xs text-faint">added</span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </Popover>
      </div>

      {/* Wheel */}
      <div className="relative mx-auto w-72 h-72 mb-4">
        {/* pointer */}
        <div className="absolute left-1/2 -translate-x-1/2 -top-1 z-10 w-0 h-0 border-l-[10px] border-r-[10px] border-t-[16px] border-l-transparent border-r-transparent border-t-(--text-main)" />
        <svg viewBox="0 0 200 200" className="w-full h-full">
          <g
            style={{
              transform: `rotate(${rotation}deg)`,
              transformOrigin: "100px 100px",
              transition: spinning
                ? `transform ${SPIN_SECONDS}s cubic-bezier(0.15, 0.9, 0.25, 1)`
                : "none",
            }}
          >
            {segments.length === 0 && (
              <circle
                cx="100"
                cy="100"
                r="98"
                style={{ fill: "var(--pill-bg)", stroke: "var(--btn-bottom)" }}
                strokeDasharray="4 4"
              />
            )}
            {segments.map((seg) => {
              if (segments.length === 1) {
                return (
                  <g key={seg.entry.id}>
                    <circle cx="100" cy="100" r="98" fill={seg.color} />
                    <text
                      x="100"
                      y="80"
                      textAnchor="middle"
                      className="fill-gray-800"
                      fontSize="9"
                    >
                      {seg.entry.text}
                    </text>
                  </g>
                );
              }
              const mid = (seg.start + seg.end) / 2;
              const rad = (mid * Math.PI) / 180;
              const labelR = 62;
              const lx = 100 + labelR * Math.cos(rad);
              const ly = 100 + labelR * Math.sin(rad);
              const flip = mid > 90 && mid < 270;
              const label =
                seg.entry.text.length > 14
                  ? seg.entry.text.slice(0, 13) + "…"
                  : seg.entry.text;
              return (
                <g key={seg.entry.id}>
                  <path
                    d={segmentPath(100, 100, 98, seg.start, seg.end)}
                    fill={seg.color}
                    style={{ stroke: "var(--card-tint)" }}
                    strokeWidth="1"
                  />
                  <text
                    x={lx}
                    y={ly}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    transform={`rotate(${mid + 90 + (flip ? 180 : 0)} ${lx} ${ly})`}
                    className="fill-gray-800"
                    fontSize="7"
                  >
                    {label}
                  </text>
                </g>
              );
            })}
          </g>
          <circle
            cx="100"
            cy="100"
            r="10"
            style={{ fill: "var(--card-tint)", stroke: "var(--btn-bottom)" }}
          />
        </svg>
        {/* result popup over the wheel */}
        {winner && (
          <div className="absolute inset-0 z-20 flex items-center justify-center p-4">
            <div className="wheel-pop panel rounded-2xl shadow-2xl overflow-hidden w-64">
              {/* gradient header strip */}
              <div
                className="h-2 w-full"
                style={{
                  background:
                    "linear-gradient(90deg, var(--btn-top), var(--btn-bottom))",
                }}
              />
              <div className="px-6 py-6 text-center">
                <div
                  className="mx-auto w-12 h-12 rounded-full flex items-center justify-center text-2xl mb-3 ring-4 ring-white/60"
                  style={{
                    background:
                      "linear-gradient(180deg, var(--btn-top), var(--btn-bottom))",
                  }}
                >
                  🎯
                </div>
                <p className="text-xs font-semibold text-faint uppercase tracking-widest mb-1">
                  Your next task
                </p>
                <p className="font-medium text-xl text-main leading-snug break-words mb-5">
                  {winner}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setWinner(null);
                    // wheel empties only after you dismiss the result
                    setEntries([]);
                  }}
                  className="button px-6 py-2 rounded-full text-sm cursor-pointer shadow-md hover:brightness-110 transition"
                >
                  Let's do it
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {entries.length === 0 && (
        <p className="text-sm text-soft italic text-center mb-3">
          Create or import tasks to build your wheel.
        </p>
      )}

      <button
        type="button"
        onClick={spin}
        disabled={spinning || entries.length === 0 || winner}
        className="button px-6 py-2 rounded text-sm cursor-pointer w-full mb-4 disabled:opacity-50 disabled:cursor-default"
      >
        {spinning ? "Spinning…" : "Spin"}
      </button>

      {/* Manual add + weight controls */}
      <div className="flex gap-2 mb-3">
        <input
          value={newEntryText}
          onChange={(e) => setNewEntryText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addEntry()}
          placeholder="Add a task to the wheel"
          className="field px-2 py-1 text-sm flex-1 min-w-0"
        />
        <button
          type="button"
          onClick={addEntry}
          className="button px-3 py-1 rounded text-sm cursor-pointer"
        >
          Add
        </button>
      </div>
      {entries.length > 0 && (
        <ul className="flex flex-col gap-1">
          {entries.map((entry, i) => (
            <li
              key={entry.id}
              className="flex items-center gap-2 pill rounded-md px-3 py-1.5 text-sm"
            >
              <span
                className="w-3 h-3 rounded-sm shrink-0"
                style={{
                  backgroundColor: SEGMENT_COLORS[i % SEGMENT_COLORS.length],
                }}
              />
              <span className="flex-1 truncate">{entry.text}</span>
              <select
                value={entry.weight}
                onChange={(e) => setWeight(entry.id, Number(e.target.value))}
                title="Chance weight"
                className="field px-1 py-0.5 text-xs cursor-pointer"
              >
                {WEIGHTS.map((w) => (
                  <option key={w} value={w}>
                    ×{w}
                  </option>
                ))}
              </select>
              <span className="text-xs text-soft w-10 text-right">
                {Math.round((entry.weight / totalWeight) * 100)}%
              </span>
              <button
                type="button"
                onClick={() => removeEntry(entry.id)}
                aria-label={`Remove ${entry.text}`}
                title="Remove"
                className="cursor-pointer text-soft hover:text-(--text-main)"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
