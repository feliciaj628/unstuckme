import { useEffect, useState } from "react";
import Popover from "../ui/Popover";
import { useCategories } from "../../providers/categories";
import { BINGO_LEVELS, BINGO_PRESETS } from "../../utils/BingoPresets";
import { loadFocus, saveFocus } from "../../utils/focus";
import { newId } from "../../utils/ids";

const BOARD_SIZES = [3, 4, 5];
const DEFAULT_SIZE = 5;
// board (cells, size, and level) survive leaving the page; this device only
const STORAGE_KEY = "bingoBoard";
const CUSTOM_PRESETS_KEY = "bingoCustomPresets";

const emptyBoard = (size) =>
  Array.from({ length: size * size }, () => ({ text: "", done: false }));

// unbiased fisher-yates shuffle; returns a new array
function shuffle(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// module scope: localStorage reads aren't pure, keep out of render
function loadSaved() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    const cells = saved?.cells;
    if (
      Array.isArray(cells) &&
      [9, 16, 25].includes(cells.length) &&
      cells.every((c) => typeof c?.text === "string")
    ) {
      const size = Math.sqrt(cells.length);
      return {
        cells: cells.map((c) => ({ text: c.text, done: !!c.done })),
        size,
        level: saved.level,
      };
    }
  } catch {
    /* corrupt - start fresh */
  }
  return null;
}

export default function BingoBoard({ tasks = [], setTasks, projects = [] }) {
  const [saved] = useState(loadSaved);
  const [size, setSize] = useState(() => saved?.size ?? DEFAULT_SIZE);
  const [cells, setCells] = useState(() => saved?.cells ?? emptyBoard(DEFAULT_SIZE));
  const { emojiFor } = useCategories();
  const [focusId, setFocusId] = useState(loadFocus);
  const [level, setLevel] = useState(() =>
    BINGO_LEVELS.some((l) => l.id === saved?.level) ? saved.level : "medium",
  );
  const [customPresets, setCustomPresets] = useState(() => {
    try {
      const value = JSON.parse(localStorage.getItem(CUSTOM_PRESETS_KEY));
      return Array.isArray(value) ? value : [];
    } catch {
      return [];
    }
  });
  const [taskDraft, setTaskDraft] = useState("");
  const [customMode, setCustomMode] = useState(false);
  const [taskEntryOpen, setTaskEntryOpen] = useState(false);

  const saveCustomPreset = () => {
    const items = cells.map((cell) => cell.text.trim());
    if (items.length !== size * size || items.some((item) => !item)) {
      window.alert(`Fill all ${size * size} squares before saving a preset.`);
      return;
    }
    const name = window.prompt("Name this bingo preset")?.trim();
    if (!name) return;
    const preset = {
      id: `custom-${newId()}`,
      name,
      desc: `${size}×${size} custom preset`,
      items: Object.fromEntries(BINGO_LEVELS.map((item) => [item.id, items])),
    };
    setCustomPresets((previous) => {
      const next = [...previous, preset];
      try {
        localStorage.setItem(CUSTOM_PRESETS_KEY, JSON.stringify(next));
      } catch {
        /* private mode etc. */
      }
      return next;
    });
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ cells, level, size }));
    } catch {
      /* private mode etc. */
    }
  }, [cells, level, size]);
  const changeSize = (nextSize) => {
    setCells((previous) =>
      Array.from({ length: nextSize * nextSize }, (_, index) =>
        previous[index] ?? { text: "", done: false },
      ),
    );
    setSize(nextSize);
  };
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
  const enteredTasks = [
    ...new Map(
      taskDraft
        .split(/\n/)
        .map((text) => text.trim())
        .filter(Boolean)
        .map((text) => [text.toLocaleLowerCase(), text]),
    ).values(),
  ];
  const shuffleEnteredTasks = () => {
    const shuffled = shuffle(enteredTasks);
    setCells(
      Array.from({ length: size * size }, (_, index) => ({
        text: shuffled[index] ?? "",
        done: false,
      })),
    );
  };

  const checkBingo = () => {
    const isDone = (r, c) => cells[r * size + c].done;
    for (let r = 0; r < size; r++) {
      if ([...Array(size)].every((_, c) => isDone(r, c))) return true;
    }
    for (let c = 0; c < size; c++) {
      if ([...Array(size)].every((_, r) => isDone(r, c))) return true;
    }
    if ([...Array(size)].every((_, i) => isDone(i, i))) return true;
    if ([...Array(size)].every((_, i) => isDone(i, size - 1 - i))) return true;
    return false;
  };

  const hasBingo = checkBingo();

  const resetBoard = () => {
    setCells(emptyBoard(size));
  };

  // deal a random board-sized subset from a preset's pool at the chosen level
  const loadPreset = (preset) => {
    const pool = preset.items
      ? preset.items[level]
      : BINGO_PRESETS.filter((p) => p.items).flatMap((p) => p.items[level]);
    const dealt = shuffle([...new Set(pool)]).slice(0, size * size);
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
    <div className={`mx-auto card p-6 ${size === 3 ? "max-w-md" : size === 4 ? "max-w-xl" : "max-w-2xl"}`}>
      <div className="flex items-center justify-between mb-4">
        <label className="flex items-center gap-1 text-xs text-soft">
          Board size
          <select
            aria-label="Bingo board size"
            value={size}
            onChange={(event) => changeSize(Number(event.target.value))}
            className="pill rounded px-1 py-1 text-xs"
          >
            {BOARD_SIZES.map((boardSize) => (
              <option key={boardSize} value={boardSize}>
                {boardSize}×{boardSize}
              </option>
            ))}
          </select>
        </label>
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
                {customPresets.map((preset) => (
                  <div key={preset.id} className="flex items-center">
                    <button
                      type="button"
                      onClick={() => {
                        loadPreset(preset);
                        close();
                      }}
                      className="flex-1 text-left px-2 py-1.5 text-sm rounded pill-hover cursor-pointer"
                    >
                      <div className="font-semibold text-main">{preset.name}</div>
                      <div className="text-xs text-soft">{preset.desc}</div>
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${preset.name} preset`}
                      onClick={() =>
                        setCustomPresets((previous) => {
                          const next = previous.filter((item) => item.id !== preset.id);
                          localStorage.setItem(CUSTOM_PRESETS_KEY, JSON.stringify(next));
                          return next;
                        })
                      }
                      className="px-2 py-1 text-soft hover-danger"
                    >
                      Remove
                    </button>
                  </div>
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
                className="pill pill-hover text-soft px-3 py-1 rounded-full text-xs cursor-pointer"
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
            className="text-xs text-soft hover-danger cursor-pointer px-2 py-1.5 -my-1.5 rounded-md"
          >
            Reset
          </button>
        </div>
      </div>
      <div className="flex gap-2 mb-4">
        <button
          type="button"
          onClick={() => setCustomMode(false)}
          aria-pressed={!customMode}
          className={`pill rounded px-3 py-1.5 text-sm ${!customMode ? "font-semibold text-main" : "text-soft"}`}
        >
          Preset boards
        </button>
        <button
          type="button"
          onClick={() => setCustomMode(true)}
          aria-pressed={customMode}
          className={`pill rounded px-3 py-1.5 text-sm ${customMode ? "font-semibold text-main" : "text-soft"}`}
        >
          Custom board
        </button>
      </div>

      {hasBingo && (
        <div className="mb-4 text-center notice-warn border rounded py-2 font-bold">
          🎉 BINGO! 🎉
        </div>
      )}
      {customMode && (
        <div className="mb-4">
          <button
            type="button"
            onClick={() => setTaskEntryOpen((open) => !open)}
            aria-expanded={taskEntryOpen}
            className="text-sm font-semibold text-main rounded px-2 py-1 pill-hover"
          >
            {taskEntryOpen ? "Hide task entry" : "Add tasks"}{" "}
            <span className="text-soft">({enteredTasks.length}/{size * size})</span>
            {enteredTasks.length > size * size && (
              <span className="text-danger ml-2">too many tasks</span>
            )}
          </button>
          {taskEntryOpen && (
            <div className="mt-2">
              <label htmlFor="bingo-task-list" className="block text-xs text-soft mb-2">
                Enter one task per line, then shuffle them onto this board.
              </label>
              <textarea
                id="bingo-task-list"
                value={taskDraft}
                onChange={(event) => setTaskDraft(event.target.value)}
                placeholder={"Drink a glass of water\nTake a short walk\nClear one surface"}
                rows={4}
                className="w-full rounded-lg border border-soft bg-transparent p-3 text-sm text-main"
              />
              <p className={`text-sm font-semibold ${enteredTasks.length > size * size ? "text-danger" : "text-soft"}`}>
                {enteredTasks.length}/{size * size} tasks
              </p>
              <button
                type="button"
                onClick={shuffleEnteredTasks}
                disabled={!enteredTasks.length || enteredTasks.length > size * size}
                className="button mt-2 px-3 py-1.5 rounded text-sm cursor-pointer disabled:opacity-50"
              >
                Shuffle onto board
              </button>
            </div>
          )}
        </div>
      )}

      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
        {cells.map((cell, index) => (
          <div
            key={index}
            className={`group relative aspect-square border rounded-lg p-1 transition-colors ${
              cell.done
                ? "pill border-soft"
                : "pill border-soft pill-hover"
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
              className={`bingo-cell-text relative w-full h-full resize-none overflow-hidden text-center text-[10px] sm:text-xs bg-transparent rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-(--btn-bottom) placeholder:text-faint px-1 sm:px-3 pt-3 ${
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
                text={cell.text.trim()}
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
                aria-label={`${cell.done ? "Mark not done" : "Mark done"}: ${cell.text.trim()}`}
                aria-pressed={cell.done}
                className={`absolute top-1 right-1 w-5 h-5 rounded-full border flex items-center justify-center text-xs transition-opacity ${
                  cell.done
                    ? "pill border-soft text-soft"
                    : "pill border-soft text-transparent hover:border-(--success) opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus:opacity-100 pointer-coarse:opacity-100"
                }`}
              >
                {cell.done ? "↺" : "✓"}
              </button>
            )}
          </div>
        ))}
      </div>
      {customMode && !customPresets.some((preset) =>
        JSON.stringify(preset.items?.[level]) ===
        JSON.stringify(cells.map((cell) => cell.text.trim()))
      ) && (
        <button
          type="button"
          onClick={saveCustomPreset}
          className="button mt-4 px-3 py-1.5 rounded text-sm cursor-pointer"
        >
          Save board to presets
        </button>
      )}
    </div>
  );
}

// top-left corner of a filled square: send it to today's goals or pin it
function SquareMenu({ text, inToday, pinned, onToday, onPin }) {
  return (
    <div className="absolute top-1 left-1">
      <Popover
        panelClassName="w-44"
        button={({ toggle }) => (
          <button
            type="button"
            onClick={toggle}
            title="Add to today or pin"
            aria-label={`Add to today or pin: ${text}`}
            className="w-5 h-5 rounded-full border pill border-soft text-soft flex items-center justify-center text-xs cursor-pointer opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus:opacity-100 pointer-coarse:opacity-100 transition-opacity"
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
