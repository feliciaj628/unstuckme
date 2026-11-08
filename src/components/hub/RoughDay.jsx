import { useState } from "react";
import { useCategories } from "../../providers/categories";
import { addCompletion, removeCompletion } from "../../utils/progress";
import {
  CARE_CATEGORY,
  ROUGH_STAGES,
  easiestFirst,
} from "../../utils/roughDay";

// the rough-day ladder at the top of Today's goals (utils/roughDay): basic
// care, a tiny reset, then one small real goal, each step a win. one stage
// shows at a time, with no minimum to move on. tasks: today's goals;
// confirmComplete(id) checks one off; addGoal(goal) adds one and returns
// its id
export default function RoughDay({
  state,
  update,
  tasks,
  confirmComplete,
  addGoal,
  setProgress,
}) {
  const { categories } = useCategories();

  // ladder wins count under "Care" even though it isn't one of the user's
  // categories (otherwise they'd land in "Uncategorized")
  const buckets = [...categories, CARE_CATEGORY];
  const toggleStep = (step) => {
    const at = state.done[step.id];
    if (at) {
      update({
        done: Object.fromEntries(
          Object.entries(state.done).filter(([id]) => id !== step.id),
        ),
      });
      setProgress((p) => removeCompletion(p, CARE_CATEGORY, buckets, at));
      return;
    }
    // a quiet tick, no confetti: these are small steps, checked in a row
    const now = new Date().toISOString();
    update({ done: { ...state.done, [step.id]: now } });
    setProgress((p) => addCompletion(p, CARE_CATEGORY, buckets, now));
  };

  // one stage at a time, like pages, with no minimum: Next is always there
  // (check as many or as few as feel doable)
  const page = Math.min(state.page, ROUGH_STAGES.length - 1);
  const stage = ROUGH_STAGES[page];
  const nextStage = ROUGH_STAGES[page + 1];
  const canNext = !!nextStage;

  // the current step's title leads the card, with dots for the pages
  const header = (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5">
        <h3 className="font-semibold text-sm text-main">{stage.title}</h3>
        <span
          className="flex gap-1"
          aria-label={`Step ${page + 1} of ${ROUGH_STAGES.length}`}
        >
          {ROUGH_STAGES.map((s, i) => (
            <span
              key={s.id}
              className={`w-1.5 h-1.5 rounded-full ${
                i === page ? "bg-(--btn-bottom)" : "bg-(--field-border)"
              }`}
            />
          ))}
        </span>
      </div>
      <button
        type="button"
        onClick={() => update({ on: false })}
        className="text-xs text-soft hover:text-main cursor-pointer shrink-0"
      >
        End
      </button>
    </div>
  );

  // a page's steps, as chips that wrap across the card
  const stageBody = (stage) => {
    if (!stage.steps) {
      return (
        <SmallThing
          state={state}
          update={update}
          tasks={tasks}
          confirmComplete={confirmComplete}
          addGoal={addGoal}
        />
      );
    }
    return (
      <div className="flex flex-wrap gap-1.5">
        {stage.steps.map((step) => {
          const done = !!state.done[step.id];
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => toggleStep(step)}
              aria-pressed={done}
              className={`inline-flex items-center gap-2 text-left text-sm rounded-full border px-3 py-1.5 cursor-pointer transition-colors ${
                done
                  ? "pill border-transparent text-soft"
                  : "border-[color-mix(in_srgb,var(--field-border-lite)_50%,transparent)] hover:pill text-main"
              }`}
            >
              <span
                aria-hidden
                className={`w-4 h-4 shrink-0 rounded border flex items-center justify-center text-[10px] ${
                  done
                    ? "bg-(--btn-bottom) border-(--btn-bottom) text-white"
                    : "border-(--field-border)"
                }`}
              >
                {done ? "✓" : ""}
              </span>
              <span className={done ? "line-through" : ""}>{step.text}</span>
            </button>
          );
        })}
      </div>
    );
  };

  const stageView = <section className="mt-3">{stageBody(stage)}</section>;

  // ‹ Back on the left; Next on the right. the row only shows when one of
  // them does
  const pager = (page > 0 || canNext) && (
    <div className="mt-4 flex items-center justify-between gap-3">
      {page > 0 ? (
        <button
          type="button"
          onClick={() => update({ page: page - 1 })}
          className="text-xs text-soft hover:text-main cursor-pointer"
        >
          ‹ Back
        </button>
      ) : (
        <span />
      )}
      {canNext && (
        <button
          type="button"
          onClick={() => update({ page: page + 1 })}
          className="text-xs font-semibold text-main hover:underline cursor-pointer"
        >
          Next: {nextStage.title} →
        </button>
      )}
    </div>
  );

  return (
    <div className="rounded-xl border border-(--field-border-lite) px-4 py-3.5 mb-4">
      {header}

      {stageView}
      {pager}
    </div>
  );
}

// stage 3: today's easiest open goal (or a 2-minute version of it, or a new
// small one when the list is empty), checked off for real
function SmallThing({ state, update, tasks, confirmComplete, addGoal }) {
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
    <div className="flex gap-2 mt-2">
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
        className="field px-2.5 py-1.5 text-sm flex-1 min-w-0"
      />
      <button
        type="button"
        onClick={submit}
        className="button px-3 py-1 rounded text-sm cursor-pointer shrink-0"
      >
        Add
      </button>
    </div>
  );

  if (!pick) {
    return (
      <div className="pill rounded-lg px-3 py-2.5">
        <p className="text-sm text-soft">Add one small thing.</p>
        {input("e.g. reply to one message")}
      </div>
    );
  }

  // the pick looks like the ladder's steps: tick it to check the goal off
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => {
          confirmComplete(pick.id);
          // the day's done: the ladder ends ("Start small" reopens it)
          update({ thingId: pick.id, on: false });
        }}
        className="flex items-center gap-2 text-left text-sm rounded-lg px-3 py-2 pill-hover text-main cursor-pointer transition-colors"
      >
        <span
          aria-hidden
          className="w-4 h-4 shrink-0 rounded border border-(--field-border)"
        />
        <span>{pick.text}</span>
      </button>
      <div className="flex flex-wrap gap-4 px-1 text-xs">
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
