import { useState, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import PageTitle from "../components/ui/PageTitle";
import {
  TwoMinuteStart,
  BreakItDown,
  HalfAss,
  Exposure,
  Transition,
  Refine,
  Rebel,
  SmallestStep,
  Momentum,
  Breather,
} from "../components/tasks/StartStrategies";
import { START_NEEDS } from "../utils/StartNeeds";
import {
  ROUGH_STAGES,
  easiestFirst,
  useLowCheckIn,
  useRoughSteps,
} from "../utils/roughDay";
import { createStore } from "../utils/localStore";
import { localDateKey } from "../utils/dates";
import { newId } from "../utils/ids";
import { parseWorkFor } from "../utils/taskTimer";
import { useToday } from "../utils/useToday";

// "Unstuck" (beta): a guided walk from "how are you" to two minutes on one
// task. it borrows Start small's care steps and Get Started's strategies,
// but keeps its own state and counts nothing in Progress: ticks here are
// just for you. the walk is kept for the day, so leaving picks up where it was.
// each step shows its question and choices only; anything explanatory sits
// behind the ⓘ next to the question

const FEELINGS = [
  { id: "empty", title: "Running on empty", desc: "Tired, foggy, low." },
  { id: "anxious", title: "Anxious or overwhelmed", desc: "It feels like a lot." },
  { id: "scattered", title: "Scattered", desc: "Too many things in my head." },
  { id: "stuck", title: "Okay, just can't start", desc: "I'm fine, it's this task." },
];

// what's in the way -> START_NEEDS ids, best match first
const BLOCKERS = [
  { id: "huge", title: "It feels huge", needs: ["unclear", "big", "momentum"] },
  { id: "where", title: "I don't know where to start", needs: ["unclear", "big", "begin"] },
  { id: "perfect", title: "It has to be good", needs: ["halfass", "rough"] },
  { id: "dread", title: "I dread it", needs: ["exposure", "begin", "rebel"] },
  { id: "switch", title: "I'm in the middle of something else", needs: ["transition", "momentum"] },
  { id: "resist", title: "I just don't want to", needs: ["rebel", "halfass", "begin"] },
];

const STRATEGIES = {
  timer: TwoMinuteStart,
  breakdown: BreakItDown,
  halfass: HalfAss,
  exposure: Exposure,
  transition: Transition,
  refine: Refine,
  rebel: Rebel,
  smallest: SmallestStep,
  momentum: Momentum,
};

const stage = (id) => ROUGH_STAGES.find((s) => s.id === id);
// chips a tick group shows before "More"
const CHIPS_SHOWN = 3;
// goals the task step shows
const TASKS_SHOWN = 3;

const STEP_TITLES = {
  feel: "How are you right now?",
  care: "Look after yourself first",
  breathe: "Breathe for a minute",
  dump: "Feeling scattered?",
  ready: "Get ready",
  task: "What do you want to start?",
  why: "What's in the way?",
  setup: "Set up your space",
  go: "Two minutes. That's all.",
  after: "How did that go?",
};

// the ⓘ text per step (the try step's is its strategy's description)
const STEP_INFO = {
  feel: "Pick all that fit. Running on empty adds a few look-after-yourself steps, anxious a minute of breathing, scattered a brain dump or an anchor.",
  care: "Tick whatever you can. None is fine too. Ticks here don't count as wins.",
  breathe: "Box breathing: in, hold, out, hold, four seconds each. Stop whenever you like.",
  dump: "A brain dump gets it all out of your head; it's only kept here, not added to your lists. An anchor is one steady thing, like music or a body double, that holds you to the task.",
  ready: "A bit of each. Tick, breathe, or jot down whatever helps. Skip any.",
  task: "Pick one, let the dice choose, type a new one, or skip if you already know what it is.",
  why: "Pick the closest. You'll get one way in to try, and can ask for another.",
  setup: "A couple of these make starting easier. Skip any.",
  go: "Stop when the timer ends if you want. Starting was the point.",
  after: "Rolling takes you to your Hub. Still stuck tries a different way in.",
};

// the step each feeling adds before the task, in walk order: look after the
// body, calm down, then clear the head. "stuck" adds nothing
const EXTRAS = [
  ["empty", "care"],
  ["anxious", "breathe"],
  ["scattered", "dump"],
];
// more extras than this fold into one "Get ready" screen
const MAX_EXTRAS = 2;

const stepsFor = (feelings) => {
  const extras = EXTRAS.filter(([f]) => feelings.includes(f)).map(([, s]) => s);
  return [
    "feel",
    ...(extras.length > MAX_EXTRAS ? ["ready"] : extras),
    "task",
    "why",
    "try",
    "setup",
    "go",
    "after",
  ];
};

// anxious: "I dread it" leads the blockers, and a huge or unclear task
// starts with Exposure (just look at it) before shrinking it
const blockersFor = (feelings) =>
  feelings.includes("anxious")
    ? [
        BLOCKERS.find((b) => b.id === "dread"),
        ...BLOCKERS.filter((b) => b.id !== "dread"),
      ]
    : BLOCKERS;
const EXPOSURE_FIRST = ["huge", "where"];

const parse = (raw) => {
  try {
    const saved = JSON.parse(raw);
    return saved && typeof saved === "object" ? saved : null;
  } catch {
    return null;
  }
};
const store = createStore("unstuckFlow", parse);

// today's blank walk. skipped: no task picked, so strategies work on
// `scratch` (kept here, saved to no task); tried: needs that didn't get it
// moving this time; shift: how many times "Something else" was pressed;
// ticks: care/setup steps checked here (not counted anywhere else)
const blank = (date) => ({
  date,
  step: "feel",
  feelings: [],
  // the scattered step: "dump" or "anchor" (null until picked), and the
  // dump's jotted thoughts
  focus: null,
  dump: "",
  taskId: null,
  skipped: false,
  scratch: {},
  blocker: null,
  tried: [],
  shift: 0,
  ticks: {},
  finished: false,
});

// the task strategies get when the task step was skipped
const SCRATCH_ID = "unstuck-scratch";
const scratchTask = (scratch) => ({
  id: SCRATCH_ID,
  text: "",
  description: "",
  subtasks: [],
  ...scratch,
});

function useFlow() {
  const todayKey = localDateKey(useToday());
  const saved = useSyncExternalStore(store.subscribe, store.read);
  const today = (saved) =>
    saved?.date === todayKey ? { ...blank(todayKey), ...saved } : blank(todayKey);
  const state = today(saved);
  // reads the store fresh, so two updates in one handler (a strategy saving
  // the scratch task, then moving on) don't undo each other
  const update = (changes) => store.write({ ...today(store.read()), ...changes });
  const reset = () => store.write(blank(todayKey));
  return { state, update, reset };
}

const quiet = "text-sm text-soft hover:text-main cursor-pointer";

function Unstuck({ tasks, setTasks }) {
  const { state, update, reset } = useFlow();
  const todayKey = localDateKey(useToday());
  const todayTasks = tasks.filter(
    (t) => !t.deferredUntil || t.deferredUntil <= todayKey,
  );
  const task = state.skipped
    ? scratchTask(state.scratch)
    : tasks.find((t) => t.id === state.taskId);

  const scattered = state.feelings.includes("scattered");
  const steps = stepsFor(state.feelings);
  // a task deleted mid-walk sends it back to picking one
  const past = (id) => steps.indexOf(state.step) > steps.indexOf(id);
  const stepId = !task && past("task") ? "task" : state.step;
  const at = Math.max(0, steps.indexOf(stepId));
  const go = (id) => update({ step: id });
  const back = () => at > 0 && go(steps[at - 1]);
  const next = () => go(steps[at + 1]);
  const need = stepId === "try" ? currentNeed(state) : null;

  const updateTask = (id, changes) => {
    if (id === SCRATCH_ID) {
      update({ scratch: { ...state.scratch, ...changes } });
      return;
    }
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...changes } : t)));
  };

  // a new task lands in Today like one from the hub's add bar
  const addTask = (text) => {
    const id = newId();
    setTasks((prev) => [
      ...prev,
      {
        id,
        text,
        workMinutes: parseWorkFor(text),
        done: false,
        description: "",
        subtasks: [],
      },
    ]);
    update({ taskId: id, skipped: false, step: "why" });
  };

  const tick = (id) => {
    const { [id]: was, ...rest } = state.ticks;
    update({ ticks: was ? rest : { ...state.ticks, [id]: true } });
  };

  const focusStep = (
    <FocusStep
      mode={state.focus}
      onMode={(focus) => update({ focus })}
      dump={state.dump}
      onDump={(dump) => update({ dump })}
      ticks={state.ticks}
      onTick={tick}
    />
  );

  const body = () => {
    switch (stepId) {
      case "feel":
        return (
          <FeelStep
            selected={state.feelings}
            onToggle={(id) =>
              update({
                feelings: state.feelings.includes(id)
                  ? state.feelings.filter((f) => f !== id)
                  : [...state.feelings, id],
              })
            }
          />
        );
      case "care":
        return <CareLists ticks={state.ticks} onTick={tick} />;
      case "breathe":
        return <Breather onDone={next} />;
      case "dump":
        return focusStep;
      case "ready":
        return (
          <div className="flex flex-col gap-5">
            <CareLists ticks={state.ticks} onTick={tick} />
            <Fold label="🫁 Breathe for a minute">
              <Breather onDone={next} />
            </Fold>
            {FOCUS_CHOICES.map((c) => (
              <Fold key={c.id} label={c.title}>
                <FocusStep
                  mode={c.id}
                  dump={state.dump}
                  onDump={(dump) => update({ dump })}
                  ticks={state.ticks}
                  onTick={tick}
                />
              </Fold>
            ))}
          </div>
        );
      case "task":
        return (
          <TaskStep
            tasks={todayTasks}
            pickFirst={scattered}
            onPick={(taskId) => update({ taskId, skipped: false, step: "why" })}
            onSkip={() =>
              update({ taskId: null, skipped: true, scratch: {}, step: "why" })
            }
            onCreate={addTask}
          />
        );
      case "why":
        return (
          <Choices
            items={blockersFor(state.feelings)}
            onPick={(blocker) =>
              update({ blocker, step: "try", shift: 0, tried: [] })
            }
          />
        );
      case "try":
        return (
          <TryStep
            key={`${state.blocker}-${state.shift}`}
            need={need}
            task={task}
            updateTask={updateTask}
            onDone={() =>
              // the 2-minute start already was the timer: skip the Go step
              go(need?.strategy === "timer" ? "after" : "setup")
            }
            onOther={() => update({ shift: state.shift + 1 })}
          />
        );
      case "setup":
        return (
          <TickList stage={stage("setup")} ticks={state.ticks} onTick={tick} />
        );
      case "go":
        return <GoStep task={task} updateTask={updateTask} onDone={next} />;
      case "after":
        return (
          <AfterStep
            onStuck={() => {
              const tried = currentNeed(state);
              update({
                step: "why",
                tried: tried ? [...state.tried, tried.id] : state.tried,
                shift: 0,
              });
            }}
            onFinish={() => update({ finished: true })}
          />
        );
      default:
        return null;
    }
  };

  if (state.finished) {
    return (
      <Shell>
        <div className="rough-stage-in py-6 text-center">
          <p className="text-4xl" aria-hidden>
            🌱
          </p>
          <h2 className="text-xl font-semibold text-main mt-3">You started.</h2>
          <div className="flex justify-center gap-2 mt-6">
            <Link to="/hub" className="button px-5 py-2 rounded-full text-sm">
              Back to My Hub
            </Link>
            <button
              type="button"
              onClick={reset}
              className="chip px-5 py-2 rounded-full text-sm cursor-pointer hover:brightness-95"
            >
              Start over
            </button>
          </div>
        </div>
      </Shell>
    );
  }

  const info = need ? (
    need.desc
  ) : (stepId === "task" && scattered) || stepId === "dump" ? (
    <>
      {STEP_INFO[stepId]}{" "}
      {stepId === "dump" ? "Want to keep the dump?" : "Head too full to pick?"}{" "}
      <Link to="/braindump" className="text-main underline">
        {stepId === "dump" ? "Use Brain Dump" : "Brain dump first"}
      </Link>
    </>
  ) : (
    STEP_INFO[stepId]
  );
  // steps whose own buttons move on (picking, a strategy, the timer) have
  // no Next; the rest can be skipped
  const showNext =
    ["care", "dump", "ready", "setup"].includes(stepId) ||
    (stepId === "feel" && state.feelings.length > 0);
  const title = need ? `${need.emoji} ${need.title}` : STEP_TITLES[stepId];

  return (
    <Shell>
      <div
        className="flex justify-center gap-1.5"
        aria-label={`Step ${at + 1} of ${steps.length}`}
      >
        {steps.map((s, i) => (
          <span
            key={s}
            className={`h-1.5 rounded-full transition-all duration-500 ${
              i === at ? "w-5 bg-(--btn-bottom)" : "w-1.5 bg-(--field-border)"
            }`}
          />
        ))}
      </div>
      <div key={stepId} className="rough-stage-in">
        <Heading title={title} info={info} />
        {task?.text && past("task") && (
          <p className="text-xs text-faint text-center -mt-1 truncate">
            {task.text}
          </p>
        )}
        <div className="mt-5">{body()}</div>
      </div>
      <div className="mt-8 flex items-center justify-between gap-3 text-sm">
        {at > 0 ? (
          <button type="button" onClick={back} className={quiet}>
            ‹ Back
          </button>
        ) : (
          <span />
        )}
        {showNext ? (
          <button
            type="button"
            onClick={next}
            className="font-semibold text-main hover:underline cursor-pointer"
          >
            Next →
          </button>
        ) : (
          <span />
        )}
      </div>
    </Shell>
  );
}

function Shell({ children }) {
  return (
    <div className="py-8 px-4">
      <PageTitle className="mb-8">Unstuck</PageTitle>
      <div className="rough-in mx-auto max-w-xl card p-6 sm:p-8">{children}</div>
    </div>
  );
}

// the step's question, with its explanation folded behind ⓘ
function Heading({ title, info }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-5 mb-2 text-center">
      <h2 className="inline-flex items-center gap-2 text-xl font-semibold text-main">
        {title}
        {info && (
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-label={open ? "Hide info" : "What's this?"}
            title={open ? "Hide info" : "What's this?"}
            className={`w-5 h-5 shrink-0 rounded-full border text-[11px] font-semibold leading-none flex items-center justify-center cursor-pointer ${
              open
                ? "bg-(--btn-bottom) border-(--btn-bottom) text-white"
                : "border-(--field-border) text-faint hover:text-main"
            }`}
          >
            i
          </button>
        )}
      </h2>
      {open && (
        <p className="rough-stage-in text-sm text-soft mt-2 max-w-sm mx-auto">
          {info}
        </p>
      )}
    </div>
  );
}

// cards to tap; with `selected`, each toggles (several can be on)
function Choices({ items, onPick, selected, suggested }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
      {items.map((item) => {
        const on = selected?.includes(item.id);
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onPick(item.id)}
            aria-pressed={selected ? on : undefined}
            className={`pill pill-hover rounded-md px-4 py-3 transition-colors text-left font-semibold text-main cursor-pointer ${
              on ? "ring-2 ring-(--btn-bottom)" : ""
            }`}
          >
            {item.title}
            {item.id === suggested && (
              <span
                title="From today's check-in"
                aria-label="From today's check-in"
                className="ml-2 inline-block w-1.5 h-1.5 rounded-full bg-(--btn-bottom) align-middle"
              />
            )}
            {item.desc && (
              <span className="block text-sm font-normal text-soft">
                {item.desc}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function FeelStep({ selected, onToggle }) {
  const low = useLowCheckIn();
  return (
    <Choices
      items={FEELINGS}
      selected={selected}
      onPick={onToggle}
      suggested={low ? "empty" : null}
    />
  );
}

function CareLists({ ticks, onTick }) {
  return (
    <div className="flex flex-col gap-5">
      <TickList stage={stage("basics")} label ticks={ticks} onTick={onTick} />
      <TickList stage={stage("reset")} label ticks={ticks} onTick={onTick} />
    </div>
  );
}

// a closed section of the "Get ready" screen, opened by its label
function Fold({ label, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="text-center">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={quiet}
      >
        {label} {open ? "▴" : "▾"}
      </button>
      {open && <div className="rough-stage-in mt-2 text-left">{children}</div>}
    </div>
  );
}

// scattered: get it all out (a brain dump) or hold onto one thing (an
// anchor); the choice is kept, with a link to switch
const FOCUS_CHOICES = [
  { id: "anchor", title: "⚓ Pick an anchor", desc: "One steady thing to keep you on track." },
  { id: "dump", title: "🧠 Brain dump", desc: "Get everything out of your head." },
];

// anchors are a Start small-style stage, so they share its chips (and the
// person's hidden/custom steps, under the "anchor" stage)
const ANCHOR_STAGE = {
  id: "anchor",
  title: "Anchors",
  steps: [
    { id: "anchor-song", text: "Song or playlist" },
    { id: "anchor-double", text: "Body double (a friend or a study-with-me video)" },
    { id: "anchor-playlist", text: "Your usual focus playlist" },
    { id: "anchor-noise", text: "Brown noise or rain sounds" },
    { id: "anchor-fidget", text: "Something in your hands" },
    { id: "anchor-candle", text: "Light a candle" },
    { id: "anchor-spot", text: "Work from one set spot" },
  ],
};

// both options stay on show; tapping one opens its options below (tapping
// it again closes them). without onMode (the "Get ready" screen's own
// sections) it's just the content for `mode`
function FocusStep({ mode, onMode, dump, onDump, ticks, onTick }) {
  const content =
    mode === "dump" ? (
      <textarea
        autoFocus
        maxLength={2000}
        rows={5}
        value={dump}
        onChange={(e) => onDump(e.target.value)}
        placeholder={"email Sam\nlaundry\nthat thing from Tuesday"}
        className="field w-full px-3 py-2 text-sm resize-y"
      />
    ) : mode === "anchor" ? (
      <TickList stage={ANCHOR_STAGE} ticks={ticks} onTick={onTick} />
    ) : null;
  if (!onMode) return content;
  return (
    <div className="flex flex-col gap-4">
      <Choices
        items={FOCUS_CHOICES}
        selected={mode ? [mode] : []}
        onPick={(id) => onMode(id === mode ? null : id)}
      />
      {content && (
        <div key={mode} className="rough-stage-in">
          {content}
        </div>
      )}
    </div>
  );
}

// a Start small stage's steps as chips, most-used first, under its name
// when `label`. ticking here only marks the chip: no Progress win, no use
// count
function TickList({ stage, label, ticks, onTick }) {
  const steps = useRoughSteps();
  const [all, setAll] = useState(false);
  const ordered = steps.ordered(stage);
  const shown = all ? ordered : ordered.slice(0, CHIPS_SHOWN);
  return (
    <div>
      {label && (
        <p className="text-xs text-faint text-center mb-2">{stage.title}</p>
      )}
      <div className="flex flex-wrap justify-center gap-2">
        {shown.map((step) => {
          const on = !!ticks[step.id];
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => onTick(step.id)}
              aria-pressed={on}
              className={`rough-chip inline-flex items-center gap-2 rounded-full border px-3.5 py-2 cursor-pointer ${
                on
                  ? "pill border-transparent text-soft"
                  : "border-[color-mix(in_srgb,var(--field-border-lite)_50%,transparent)] hover:pill text-main"
              }`}
            >
              <span
                aria-hidden
                className={`w-4 h-4 shrink-0 rounded-full border flex items-center justify-center text-[10px] ${
                  on
                    ? "rough-tick bg-(--btn-bottom) border-(--btn-bottom) text-white"
                    : "border-(--field-border)"
                }`}
              >
                {on ? "✓" : ""}
              </span>
              {step.text}
            </button>
          );
        })}
      </div>
      {ordered.length > CHIPS_SHOWN && (
        <div className="text-center mt-3">
          <button
            type="button"
            onClick={() => setAll((a) => !a)}
            aria-expanded={all}
            className={quiet}
          >
            {all ? "Less" : "More"}
          </button>
        </div>
      )}
    </div>
  );
}

// a few goals, easiest first; typing a new one opens on request.
// pickFirst (scattered): "Choose for me" leads as the main button
function TaskStep({ tasks, pickFirst, onPick, onCreate, onSkip }) {
  const open = easiestFirst(tasks);
  const [typing, setTyping] = useState(open.length === 0);
  const [text, setText] = useState("");
  const create = () => text.trim() && onCreate(text.trim());
  const canRoll = open.length > 1;
  const roll = () => onPick(open[Math.floor(Math.random() * open.length)].id);
  return (
    <div className="flex flex-col gap-3">
      {pickFirst && canRoll && (
        <button
          type="button"
          onClick={roll}
          className="button self-center px-5 py-2 rounded-full text-sm cursor-pointer"
        >
          🎲 Choose for me
        </button>
      )}
      {open.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {open.slice(0, TASKS_SHOWN).map((t) => (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => onPick(t.id)}
                className="w-full text-left pill pill-hover rounded-md px-3 py-2 text-sm cursor-pointer transition-colors truncate"
              >
                {t.text}
              </button>
            </li>
          ))}
        </ul>
      )}
      {typing && (
        <div className="flex gap-2">
          <input
            autoFocus
            maxLength={200}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") create();
              if (e.key === "Escape" && open.length > 0) setTyping(false);
            }}
            placeholder="Type the task"
            className="field px-3 py-1.5 text-sm flex-1 min-w-0"
          />
          <button
            type="button"
            onClick={create}
            className="button px-3 py-1 rounded text-sm cursor-pointer"
          >
            Use this
          </button>
        </div>
      )}
      <div className="flex flex-wrap justify-center gap-x-5 gap-y-1">
        {!pickFirst && canRoll && (
          <button type="button" onClick={roll} className={quiet}>
            🎲 Choose for me
          </button>
        )}
        {!typing && (
          <button type="button" onClick={() => setTyping(true)} className={quiet}>
            + Other
          </button>
        )}
        <button type="button" onClick={onSkip} className={quiet}>
          Skip
        </button>
      </div>
    </div>
  );
}

// the strategy for the blocker: best match not tried yet, moved along by
// "Something else" (wrapping round once every match has been shown)
function currentNeed(state) {
  const blocker = BLOCKERS.find((b) => b.id === state.blocker);
  if (!blocker) return null;
  const needs =
    state.feelings.includes("anxious") && EXPOSURE_FIRST.includes(blocker.id)
      ? ["exposure", ...blocker.needs.filter((id) => id !== "exposure")]
      : blocker.needs;
  const fresh = needs.filter((id) => !state.tried.includes(id));
  const pool = fresh.length ? fresh : needs;
  const id = pool[state.shift % pool.length];
  return START_NEEDS.find((n) => n.id === id);
}

// the strategy runs under the heading (which names it)
function TryStep({ need, task, updateTask, onDone, onOther }) {
  if (!need || !task) return null;
  const Strategy = STRATEGIES[need.strategy];
  return (
    <div className="flex flex-col gap-3">
      <Strategy task={task} updateTask={updateTask} onDone={onDone} />
      <button type="button" onClick={onOther} className={`self-center ${quiet}`}>
        Something else
      </button>
    </div>
  );
}

// two minutes on the first step if the strategy named one, else the task
function GoStep({ task, updateTask, onDone }) {
  if (!task) return null;
  const first = [...(task.subtasks || [])]
    .reverse()
    .find((s) => s.firstStep && !s.done);
  return (
    <div className="flex flex-col gap-2">
      {first && (
        <p className="text-center font-semibold text-main">{first.text}</p>
      )}
      <TwoMinuteStart task={task} updateTask={updateTask} onDone={onDone} />
    </div>
  );
}

function AfterStep({ onStuck, onFinish }) {
  const row =
    "pill pill-hover rounded-md px-4 py-3 transition-colors text-left font-semibold text-main cursor-pointer";
  return (
    <div className="flex flex-col gap-2">
      <Link to="/hub" className={row}>
        I'm rolling, keep going
      </Link>
      <button type="button" onClick={onStuck} className={row}>
        Still stuck
      </button>
      <button type="button" onClick={onFinish} className={row}>
        That's enough for now
      </button>
    </div>
  );
}

export default Unstuck;
