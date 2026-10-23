import { useEffect, useState } from "react";
import Popover from "../ui/Popover";
import { useCategories } from "../../providers/categories";
import { BINGO_LEVELS, BINGO_PRESETS } from "../../utils/BingoPresets";
import { loadFocus, saveFocus } from "../../utils/focus";

const SIZE = 5;
// board (cells + level) survives leaving the page; this device only
const STORAGE_KEY = "bingoBoard";

const emptyBoard = () =>
  Array.from({ length: SIZE * SIZE }, () => ({ text: "", done: false }));

// module scope: localStorage reads aren't pure, keep out of render
function loadSaved() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    const cells = saved?.cells;
    if (
      Array.isArray(cells) &&
      cells.length === SIZE * SIZE &&
      cells.every((c) => typeof c?.text === "string")
    ) {
      return {
        cells: cells.map((c) => ({ text: c.text, done: !!c.done })),
        level: saved.level,
      };
    }
  } catch {
    /* corrupt - start fresh */
  }
  return null;
}

// kept outside render scope: only event handlers call it
const newId = () => Date.now() + Math.random();

export default function BingoBoard({ tasks = [], setTasks, projects = [] }) {
  const [saved] = useState(loadSaved);
  const [cells, setCells] = useState(() => saved?.cells ?? emptyBoard());
  const { emojiFor } = useCategories();
  const [focusId, setFocusId] = useState(loadFocus);
  const [level, setLevel] = useState(() =>
    BINGO_LEVELS.some((l) => l.id === saved?.level) ? saved.level : "medium",
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ cells, level }));
    } catch {
      /* private mode etc. */
    }
  }, [cells, level]);

  const updateText = (index, text) => {
    setCells((prev) =>
      prev.map((cell, i) => (i === index ? { ...cell, text } : cell)),
    );
  };

  const toggleDone = (index) => {
    if (!cells[index].text.trim()) return; // don't mark empty squares complete
    setCells((prev) =>
      prev.map((cell, i) =>
        i === index ? { ...cell, done: !cell.done } : cell,
      ),
    );
  };

  const importTask = (text) => {
    setCells((prev) => {
      const emptyIndex = prev.findIndex((c) => !c.text.trim());
      if (emptyIndex === -1) return prev;
      return prev.map((cell, i) =>
        i === emptyIndex ? { ...cell, text } : cell,
      );
    });
  };

  const checkBingo = () => {
    const isDone = (r, c) => cells[r * SIZE + c].done;

    // rows
    for (let r = 0; r < SIZE; r++) {
      if ([...Array(SIZE)].every((_, c) => isDone(r, c))) return true;
    }
    // columns
    for (let c = 0; c < SIZE; c++) {
      if ([...Array(SIZE)].every((_, r) => isDone(r, c))) return true;
    }
    // diagonals
    if ([...Array(SIZE)].every((_, i) => isDone(i, i))) return true;
    if ([...Array(SIZE)].every((_, i) => isDone(i, SIZE - 1 - i))) return true;

    return false;
  };

  const hasBingo = checkBingo();

  const resetBoard = () => {
    setCells(emptyBoard());
  };

  // deal a random 25 cells from a preset's pool at the chosen level
  // (mixed merges that level from every other preset)
  const loadPreset = (preset) => {
    const pool = preset.items
      ? preset.items[level]
      : BINGO_PRESETS.filter((p) => p.items).flatMap((p) => p.items[level]);
    const dealt = [...new Set(pool)]
      .sort(() => Math.random() - 0.5)
      .slice(0, SIZE * SIZE);
    setCells(dealt.map((text) => ({ text, done: false })));
  };

  const onBoard = (text) => cells.some((c) => c.text === text);
  const boardFull = cells.every((c) => c.text.trim());
  const activeTasks = tasks.filter((t) => !t.done);
  const findGoal = (text) => activeTasks.find((t) => t.text === text.trim());

  // copy a square into today's goals; returns the goal's id (existing or new)
  const sendToToday = (text) => {
    const existing = findGoal(text);
    if (existing) return existing.id;
    const id = newId();
    setTasks((prev) => [
      ...prev,
      {
        id,
        text: text.trim(),
        category: "",
        difficulty: "",
        priority: "",
        timeEstimate: "",
        done: false,
        description: "",
        subtasks: [],
      },
    ]);
    return id;
  };

  // pin = the Hub's Current focus; adds the goal first if it isn't there yet
  const pinAsFocus = (text) => {
    const id = sendToToday(text);
    saveFocus(id);
    setFocusId(id);
  };

  const importSources = [
    { label: "Current Goals", tasks: activeTasks },
    ...projects.map((p) => ({
      label: p.name,
      tasks: p.tasks.filter((t) => !t.done),
    })),
  ];

  return (
    <div className="mx-auto max-w-2xl card p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-bold text-lg text-main">Task Bingo</h2>
        <div className="flex items-center gap-3">
          <Popover
            align="right"
            panelClassName="w-56"
            button={({ toggle }) => (
              <button
                type="button"
                onClick={toggle}
                className="pill pill-hover text-soft px-3 py-1 rounded-full text-xs cursor-pointer"
              >
                Presets
              </button>
            )}
          >
            {({ close }) => (
              <div className="flex flex-col">
                <p className="text-xs font-semibold text-faint uppercase tracking-wide mb-1">
                  Deal a board
                </p>
                <div className="flex gap-1 mb-2">
                  {BINGO_LEVELS.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => setLevel(l.id)}
                      aria-pressed={level === l.id}
                      className={`flex-1 text-xs px-2 py-1.5 rounded-lg cursor-pointer transition-colors ${
                        level === l.id
                          ? "pill font-semibold text-main"
                          : "text-soft pill-hover"
                      }`}
                    >
                      {l.name}
                    </button>
                  ))}
                </div>
                {BINGO_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      loadPreset(preset);
                      close();
                    }}
                    className="text-left px-2 py-1.5 text-sm rounded pill-hover cursor-pointer"
                  >
                    <div className="font-semibold text-main">{preset.name}</div>
                    <div className="text-xs text-soft">{preset.desc}</div>
                  </button>
                ))}
              </div>
            )}
          </Popover>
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
              <p className="text-sm text-soft italic">
                No tasks to import.
              </p>
            ) : (
              importSources.map((source) => (
                <div key={source.label} className="mb-2 last:mb-0">
                  <p className="text-xs font-semibold text-soft mb-1">
                    {source.label}
                  </p>
                  {source.tasks.map((task) => {
                    const imported = onBoard(task.text);
                    return (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => importTask(task.text)}
                        disabled={imported || boardFull}
                        className={`w-full text-left text-sm rounded px-2 py-1 flex items-center gap-1.5 ${
                          imported || boardFull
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
          <button
            onClick={resetBoard}
            type="button"
            className="text-xs text-soft hover:text-red-500 cursor-pointer px-2 py-1.5 -my-1.5 rounded-md"
          >
            Reset
          </button>
        </div>
      </div>

      {hasBingo && (
        <div className="mb-4 text-center bg-yellow-100 border border-yellow-300 rounded py-2 font-bold text-yellow-700">
          🎉 BINGO! 🎉
        </div>
      )}

      <div className="grid grid-cols-5 gap-2">
        {cells.map((cell, index) => (
          <div
            key={index}
            className={`group relative aspect-square border rounded-lg p-1 transition-colors ${
              cell.done
                ? "pill border-blue-200"
                : "pill border-blue-200 pill-hover"
            }`}
          >
            {/* faint wash over completed squares */}
            {cell.done && (
              <div className="absolute inset-0 rounded-lg overlay opacity-70 pointer-events-none" />
            )}
            <textarea
              value={cell.text}
              onChange={(e) => updateText(index, e.target.value)}
              placeholder="Task"
              className={`bingo-cell-text relative w-full h-full resize-none overflow-hidden text-center text-[10px] sm:text-xs bg-transparent focus:outline-none placeholder:text-faint px-1 sm:px-3 pt-3 ${
                cell.done ? "text-soft" : ""
              }`}
            />
            {/* soft corner-to-corner X across the square when done */}
            {cell.done && (
              <svg
                className="absolute inset-0 w-full h-full pointer-events-none text-(--btn-bottom) opacity-40"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
              >
                <line x1="4" y1="4" x2="96" y2="96" stroke="currentColor" strokeWidth="2" />
                <line x1="96" y1="4" x2="4" y2="96" stroke="currentColor" strokeWidth="2" />
              </svg>
            )}
            {cell.text.trim() && setTasks && (
              <SquareMenu
                inToday={!!findGoal(cell.text)}
                pinned={findGoal(cell.text)?.id === focusId}
                onToday={() => sendToToday(cell.text)}
                onPin={() => pinAsFocus(cell.text)}
              />
            )}
            {cell.text.trim() && (
              <button
                type="button"
                onClick={() => toggleDone(index)}
                title={cell.done ? "Mark not done" : "Mark done"}
                className={`absolute top-1 right-1 w-5 h-5 rounded-full border flex items-center justify-center text-xs transition-opacity ${
                  cell.done
                    ? "pill border-gray-300 text-soft"
                    : "pill border-gray-300 text-transparent hover:border-green-400 opacity-0 group-hover:opacity-100 focus:opacity-100 pointer-coarse:opacity-100"
                }`}
              >
                {cell.done ? "↺" : "✓"}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// top-left corner of a filled square: send it to today's goals or pin it
function SquareMenu({ inToday, pinned, onToday, onPin }) {
  return (
    <div className="absolute top-1 left-1">
      <Popover
        panelClassName="w-44"
        button={({ toggle }) => (
          <button
            type="button"
            onClick={toggle}
            title="Add to today or pin"
            className="w-5 h-5 rounded-full border pill border-gray-300 text-soft flex items-center justify-center text-xs cursor-pointer opacity-0 group-hover:opacity-100 focus:opacity-100 pointer-coarse:opacity-100 transition-opacity"
          >
            +
          </button>
        )}
      >
        {({ close }) => (
          <div className="flex flex-col">
            <button
              type="button"
              disabled={inToday}
              onClick={() => {
                onToday();
                close();
              }}
              className={`text-left text-sm rounded px-2 py-1.5 ${
                inToday ? "text-faint cursor-default" : "pill-hover cursor-pointer"
              }`}
            >
              {inToday ? "✓ In today's goals" : "➕ Add to today"}
            </button>
            <button
              type="button"
              disabled={pinned}
              onClick={() => {
                onPin();
                close();
              }}
              className={`text-left text-sm rounded px-2 py-1.5 ${
                pinned ? "text-faint cursor-default" : "pill-hover cursor-pointer"
              }`}
            >
              {pinned ? "📌 Pinned as focus" : "📌 Pin as focus"}
            </button>
          </div>
        )}
      </Popover>
    </div>
  );
}
