import { useState } from "react";
import { Link } from "react-router-dom";
import PageTitle from "../components/ui/PageTitle";
import { useCompleteTask } from "../components/tasks/useCompleteTask";
import { localDateKey } from "../utils/dates";
import { newId } from "../utils/ids";
import { parseWorkFor } from "../utils/taskTimer";
import { useToday } from "../utils/useToday";
import {
  ROUGH_STAGES,
  easiestFirst,
  useRoughDay,
  useRoughSteps,
  useToggleRoughStep,
} from "../utils/roughDay";

// "Start small" (utils/roughDay): the rough-day ladder as its own page,
// opened from the navbar after a low check-in. basic care, a tiny reset,
// then one small real goal from Today, each step a win. one stage shows at
// a time, with no minimum to move on; the day's progress is kept, so
// leaving and coming back picks up where it was
function StartSmall({ tasks, setTasks, setProgress }) {
  const { state, update } = useRoughDay();
  const toggleStep = useToggleRoughStep(setProgress);
  // the one small thing got done this visit: a warm note replaces the ladder
  const [finished, setFinished] = useState(false);

  // Today's goals as the hub shows them: deferred ones wait in Coming up
  const todayKey = localDateKey(useToday());
  const todayTasks = tasks.filter(
    (t) => !t.deferredUntil || t.deferredUntil <= todayKey,
  );

  const { complete } = useCompleteTask({
    list: tasks,
    setList: setTasks,
    setProgress,
  });

  // a new small goal lands in Today like one from the hub's add bar
  const addGoal = ({ text, category, difficulty }) => {
    const id = newId();
    setTasks([
      ...tasks,
      {
        id,
        text,
        category,
        difficulty,
        workMinutes: parseWorkFor(text),
        done: false,
        description: "",
        subtasks: [],
      },
    ]);
    return id;
  };

  const finish = (id) => {
    complete(id);
    update({ thingId: id });
    setFinished(true);
  };

  const page = Math.min(state.page, ROUGH_STAGES.length - 1);
  const stage = ROUGH_STAGES[page];
  const nextStage = ROUGH_STAGES[page + 1];
  const doneCount = Object.keys(state.done).length;

  // a page's steps, as chips that wrap across the card
  const stageBody = () => {
    if (!stage.steps) {
      return (
        <SmallThing
          state={state}
          update={update}
          tasks={todayTasks}
          addGoal={addGoal}
          onFinish={finish}
        />
      );
    }
    return (
      <StageSteps
        key={stage.id}
        stage={stage}
        done={state.done}
        onToggle={toggleStep}
      />
    );
  };

  const progressDots = (
    <div
      className="flex justify-center gap-1.5"
      aria-label={`Step ${page + 1} of ${ROUGH_STAGES.length}`}
    >
      {ROUGH_STAGES.map((s, i) => (
        <span
          key={s.id}
          className={`h-1.5 rounded-full transition-all duration-500 ${
            i === page ? "w-5 bg-(--btn-bottom)" : "w-1.5 bg-(--field-border)"
          }`}
        />
      ))}
    </div>
  );

  // the stage title leads; the body fades in per stage
  const stageView = (
    <div key={page} className="rough-stage-in">
      <h2 className="text-xl font-semibold text-main text-center mt-5 mb-6">
        {stage.title}
      </h2>
      {stageBody()}
    </div>
  );

  // ‹ Back on the left; Next on the right, with a quiet tally between
  const pager = (
    <div className="mt-8 flex items-center justify-between gap-3 text-sm">
      {page > 0 ? (
        <button
          type="button"
          onClick={() => update({ page: page - 1 })}
          className="text-soft hover:text-main cursor-pointer"
        >
          ‹ Back
        </button>
      ) : (
        <span />
      )}
      {doneCount > 0 && (
        <span className="text-faint" aria-live="polite">
          {doneCount} done today
        </span>
      )}
      {nextStage ? (
        <button
          type="button"
          onClick={() => update({ page: page + 1 })}
          className="font-semibold text-main hover:underline cursor-pointer"
        >
          {nextStage.title} →
        </button>
      ) : (
        <span />
      )}
    </div>
  );

  const finishedView = (
    <div key="finished" className="rough-stage-in py-6 text-center">
      <p className="text-4xl" aria-hidden>
        💛
      </p>
      <h2 className="text-xl font-semibold text-main mt-3">
        That counts. Really.
      </h2>
      <p className="text-soft mt-1">
        Anything more today is a bonus. Go easy on yourself.
      </p>
      <Link
        to="/hub"
        className="button inline-block px-5 py-2 rounded-full text-sm mt-6"
      >
        Back to My Hub
      </Link>
    </div>
  );

  return (
    <div className="py-8 px-4">
      <PageTitle
        subtitle="Go gently today. Every step counts, and none is fine too."
        className="mb-8"
      >
        Start small
      </PageTitle>
      <div className="rough-in mx-auto max-w-xl card p-6 sm:p-8">
        {finished ? (
          finishedView
        ) : (
          <>
            {progressDots}
            {stageView}
            {pager}
          </>
        )}
      </div>
      {!finished && (
        <p className="text-center text-sm mt-6">
          <Link to="/hub" className="text-soft hover:text-main">
            Go to my full list
          </Link>
        </p>
      )}
    </div>
  );
}

// how many open steps a stage shows before "Show all"
const SHOWN = 3;

// Fisher-Yates, in place
function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// a stage's steps, most-used first: three open ones at a time (ticking one
// lets the next fade in; ticked ones stay put so they can be unticked), the
// rest behind "Show all"; 🎲 swaps in three others. Edit hides steps
// ("not for me"), brings them back, and adds the person's own
export function StageSteps({ stage, done, onToggle }) {
  const steps = useRoughSteps();
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");
  // 🎲: a rolled order of step ids, until the next roll or leaving the stage
  const [rolled, setRolled] = useState(null);

  const base = steps.ordered(stage, done);
  // steps added after a roll (not in it) go last
  const rank = (s) => (rolled.includes(s.id) ? rolled.indexOf(s.id) : Infinity);
  const ordered = rolled ? [...base].sort((a, b) => rank(a) - rank(b)) : base;
  // walk the order, keeping ticked steps where they are, until SHOWN open
  // ones are in
  let open = 0;
  const shown = expanded
    ? ordered
    : ordered.filter((s) => done[s.id] || open++ < SHOWN);
  const moreCount = ordered.length - shown.length;

  // a roll brings three different open ones in: the open ones on show now
  // go to the back, the rest shuffle in front (ticked ones keep their spot)
  const roll = () => {
    const onShow = new Set(shown.map((s) => s.id));
    const fresh = shuffle(
      ordered.filter((s) => !onShow.has(s.id) && !done[s.id]),
    );
    const ticked = ordered.filter((s) => done[s.id]);
    const wasShown = ordered.filter((s) => onShow.has(s.id) && !done[s.id]);
    setRolled([...ticked, ...fresh, ...wasShown].map((s) => s.id));
  };

  const toggle = (step) => {
    steps.countUse(step.id, done[step.id] ? -1 : 1);
    onToggle(step);
  };

  const add = () => {
    const t = text.trim();
    if (!t) return;
    steps.addCustom(stage, t, newId());
    setText("");
  };

  const quiet = "text-sm text-soft hover:text-main cursor-pointer";

  if (editing) {
    const hidden = steps.hiddenFor(stage);
    return (
      <div className="rough-stage-in">
        <div className="flex flex-wrap gap-2">
          {ordered.map((step) => (
            <span
              key={step.id}
              className="inline-flex items-center gap-1 rounded-full pill pl-3.5 pr-1 py-1"
            >
              <span>{step.text}</span>
              <button
                type="button"
                onClick={() =>
                  step.custom
                    ? steps.removeCustom(step.id)
                    : steps.hide(step.id)
                }
                aria-label={`${step.custom ? "Delete" : "Hide"} ${step.text}`}
                title={step.custom ? "Delete" : "Not for me"}
                className="w-7 h-7 flex items-center justify-center rounded-full text-faint hover:text-main cursor-pointer"
              >
                ×
              </button>
            </span>
          ))}
        </div>
        {hidden.length > 0 && (
          <div className="mt-5">
            <p className="text-xs text-faint mb-2">Hidden</p>
            <div className="flex flex-wrap gap-2">
              {hidden.map((step) => (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => steps.unhide(step.id)}
                  aria-label={`Bring back ${step.text}`}
                  className="rounded-full border border-dashed border-(--field-border) px-3.5 py-1.5 text-sm text-soft hover:text-main cursor-pointer"
                >
                  + {step.text}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="flex gap-2 mt-5">
          <input
            maxLength={80}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && add()}
            placeholder="Add your own, e.g. Feed the cat"
            className="field px-3 py-2 text-sm flex-1 min-w-0"
          />
          <button
            type="button"
            onClick={add}
            className="button px-4 py-1.5 rounded text-sm cursor-pointer shrink-0"
          >
            Add
          </button>
        </div>
        <div className="mt-4 text-right">
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="text-sm font-semibold text-main hover:underline cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      {shown.length > 0 ? (
        <div className="flex flex-wrap justify-center gap-2">
          {shown.map((step) => {
            const isDone = !!done[step.id];
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => toggle(step)}
                aria-pressed={isDone}
                className={`rough-chip rough-stage-in inline-flex items-center gap-2 text-left rounded-full border px-3.5 py-2 cursor-pointer ${
                  isDone
                    ? "pill border-transparent text-soft"
                    : "border-[color-mix(in_srgb,var(--field-border-lite)_50%,transparent)] hover:pill text-main"
                }`}
              >
                <span
                  aria-hidden
                  className={`w-4 h-4 shrink-0 rounded-full border flex items-center justify-center text-[10px] ${
                    isDone
                      ? "rough-tick bg-(--btn-bottom) border-(--btn-bottom) text-white"
                      : "border-(--field-border)"
                  }`}
                >
                  {isDone ? "✓" : ""}
                </span>
                <span>{step.text}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <p className="text-center text-soft">Nothing here right now.</p>
      )}
      <div className="flex justify-center items-center gap-5 mt-4">
        {!expanded && moreCount > 0 && (
          <button
            type="button"
            onClick={roll}
            aria-label="Shuffle the ideas"
            title="Shuffle the ideas"
            className="rough-dice text-lg leading-none cursor-pointer opacity-70 hover:opacity-100"
          >
            🎲
          </button>
        )}
        {(moreCount > 0 || expanded) && (
          <button
            type="button"
            onClick={() => setExpanded((x) => !x)}
            aria-expanded={expanded}
            className={quiet}
          >
            {expanded ? "Show fewer" : "Show all"}
          </button>
        )}
        <button type="button" onClick={() => setEditing(true)} className={quiet}>
          Edit
        </button>
      </div>
    </div>
  );
}

// stage 4: today's easiest open goal (or a 2-minute version of it, or a new
// small one when the list is empty), checked off for real
function SmallThing({ state, update, tasks, addGoal, onFinish }) {
  const [skip, setSkip] = useState(0);
  const [shrinking, setShrinking] = useState(false);
  const [text, setText] = useState("");

  const candidates = easiestFirst(tasks);
  // a just-written tiny version goes first while it's still open
  const tiny = candidates.find((t) => t.id === state.tinyId);
  const pick = tiny || candidates[skip % Math.max(candidates.length, 1)];

  const submit = () => {
    const small = text.trim();
    if (!small) return;
    const id = addGoal({
      text: small,
      category: pick?.category || "",
      difficulty: "Easy",
    });
    update({ tinyId: id });
    setText("");
    setShrinking(false);
  };

  const input = (placeholder) => (
    <div className="flex gap-2 mt-3">
      <input
        autoFocus
        maxLength={200}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") submit();
          if (e.key === "Escape") setShrinking(false);
        }}
        placeholder={placeholder}
        className="field px-3 py-2 text-sm flex-1 min-w-0"
      />
      <button
        type="button"
        onClick={submit}
        className="button px-4 py-1.5 rounded text-sm cursor-pointer shrink-0"
      >
        Add
      </button>
    </div>
  );

  if (!pick) {
    return (
      <div className="pill rounded-xl px-4 py-3">
        <p className="text-soft">Add one small thing.</p>
        {input("e.g. reply to one message")}
      </div>
    );
  }

  // the pick looks like the ladder's steps: tick it to check the goal off
  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={() => onFinish(pick.id)}
        className="rough-chip flex items-center gap-3 text-left rounded-xl px-4 py-3 pill text-main cursor-pointer hover:brightness-105"
      >
        <span
          aria-hidden
          className="w-5 h-5 shrink-0 rounded-full border border-(--field-border)"
        />
        <span>{pick.text}</span>
      </button>
      <div className="flex flex-wrap justify-center gap-5 text-sm">
        {!tiny && (
          <button
            type="button"
            onClick={() => setShrinking((s) => !s)}
            className="text-soft hover:text-main cursor-pointer"
          >
            Make it smaller
          </button>
        )}
        {!tiny && candidates.length > 1 && (
          <button
            type="button"
            onClick={() => setSkip((n) => n + 1)}
            className="text-soft hover:text-main cursor-pointer"
          >
            Pick a different task
          </button>
        )}
      </div>
      {shrinking && input("A 2-minute version, e.g. open the doc")}
    </div>
  );
}

export default StartSmall;
