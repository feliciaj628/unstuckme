import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  TwoMinuteStart,
  BreakItDown,
  Breather,
  HalfAss,
  Exposure,
  Transition,
  Refine,
  Rebel,
  SmallestStep,
  Momentum,
} from "../components/tasks/StartStrategies";
import { START_NEEDS, startNeedLink } from "../utils/StartNeeds";
import { useFavoriteStrategies } from "../utils/favoriteStrategies";
import PageTitle from "../components/ui/PageTitle";
import { newId } from "../utils/ids";

function StrategyView({ strategy, ...props }) {
  if (strategy === "timer") return <TwoMinuteStart {...props} />;
  if (strategy === "breather") return <Breather {...props} />;
  if (strategy === "halfass") return <HalfAss {...props} />;
  if (strategy === "exposure") return <Exposure {...props} />;
  if (strategy === "transition") return <Transition {...props} />;
  if (strategy === "refine") return <Refine {...props} />;
  if (strategy === "rebel") return <Rebel {...props} />;
  if (strategy === "smallest") return <SmallestStep {...props} />;
  if (strategy === "momentum") return <Momentum {...props} />;
  return <BreakItDown {...props} />;
}

const DONE_MESSAGES = {
  timer: "You started. That's the hardest part.",
  firstStep: "Your first step is saved on the task.",
  breakdown: "Your steps are saved on the task.",
  breather: "A minute of breathing counts. Now pick one small thing.",
  halfass: "Sloppy is the plan. Go do the bad version.",
  exposure: "You faced it. That's real progress.",
  transition: "A softer on-ramp. Take it.",
  refine: "Now it's a list, not a feeling.",
  rebel: "Technically you didn't do the task. Yet.",
  smallest: "One small step, named. Go take it.",
  momentum: "Warm-up saved. Do it, then come back.",
};

// struggles -> which need ids they surface (same grouping as Home)
const STRUGGLES = [
  {
    id: "pick",
    title: "I can't pick a task",
    needs: ["choose", "full"],
  },
  {
    id: "big",
    title: "It feels too big",
    needs: ["begin", "big", "unclear", "momentum"],
  },
  {
    id: "anxious",
    title: "I'm anxious about it",
    needs: ["breathe", "exposure", "unclear"],
  },
  {
    id: "perfect",
    title: "It has to be perfect",
    needs: ["halfass", "rough"],
  },
  {
    id: "switch",
    title: "Switching is hard",
    needs: ["transition"],
  },
  {
    id: "resist",
    title: "I keep resisting it",
    needs: ["rebel"],
  },
];

function NeedPicker() {
  const [sub, setSub] = useState(null);
  const { favorites, toggleFavorite } = useFavoriteStrategies();
  // "all" lists every strategy in START_NEEDS order; a struggle lists its own
  const active =
    sub === "all"
      ? { needs: START_NEEDS.map((n) => n.id) }
      : STRUGGLES.find((s) => s.id === sub);
  return (
    <div className="flex flex-col gap-2">
      {active ? (
        <>
          <p className="text-sm text-soft mb-1">Pick a strategy:</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {START_NEEDS.filter((n) => active.needs.includes(n.id))
              .sort(
                (a, b) =>
                  active.needs.indexOf(a.id) - active.needs.indexOf(b.id),
              )
              .map((need) => (
                <Link
                  key={need.id}
                  to={startNeedLink(need)}
                  className="pill pill-hover rounded-md px-4 py-3 pr-10 relative transition-colors"
                >
                  <div className="font-semibold text-main">{need.title}</div>
                  <div className="text-sm text-soft">{need.desc}</div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toggleFavorite(need.id);
                    }}
                    title={
                      favorites.includes(need.id)
                        ? "Unpin from Hub"
                        : "Pin to Hub"
                    }
                    className={`absolute right-2 top-1/2 -translate-y-1/2 text-base rounded-full w-7 h-7 flex items-center justify-center transition-colors cursor-pointer ${
                      favorites.includes(need.id)
                        ? "text-(--btn-bottom)"
                        : "text-faint hover:text-main hover:pill"
                    }`}
                  >
                    {favorites.includes(need.id) ? "★" : "☆"}
                  </button>
                </Link>
              ))}
          </div>
          <button
            type="button"
            onClick={() => setSub(null)}
            className="self-start text-xs text-soft hover:text-main cursor-pointer"
          >
            ← Back
          </button>
        </>
      ) : (
        <>
          <p className="text-sm text-soft mb-1">What's making it hard?</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {STRUGGLES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSub(s.id)}
                className="pill pill-hover rounded-md px-4 py-3 transition-colors text-left cursor-pointer"
              >
                <div className="font-semibold text-main">{s.title}</div>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setSub("all")}
            className="self-start text-xs text-soft hover:text-main cursor-pointer mt-1"
          >
            View all strategies →
          </button>
        </>
      )}
    </div>
  );
}

function TaskPicker({ tasks, onPick, onCreate }) {
  const [text, setText] = useState("");
  const active = tasks.filter((t) => !t.done);
  const create = () => {
    if (!text.trim()) return;
    onCreate(text.trim());
  };
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-soft">Which task are you stuck on?</p>
      {active.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {active.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => onPick(t.id)}
                className="w-full text-left pill pill-hover rounded-md px-3 py-2 text-sm cursor-pointer transition-colors"
              >
                {t.text}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <input
          autoFocus={active.length === 0}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && create()}
          placeholder={
            active.length > 0 ? "Or type a different task" : "Type the task"
          }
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
    </div>
  );
}

function Start({ tasks, setTasks }) {
  const [params] = useSearchParams();
  const need = START_NEEDS.find(
    (n) => n.id === params.get("need") && n.strategy,
  );
  const [taskId, setTaskId] = useState(null);
  const [done, setDone] = useState(false);
  const task = tasks.find((t) => t.id === taskId);

  // switching reason (new ?need=) starts the flow over
  const [needId, setNeedId] = useState(need?.id);
  if (needId !== need?.id) {
    setNeedId(need?.id);
    setTaskId(null);
    setDone(false);
  }

  const updateTask = (id, changes) =>
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...changes } : t)),
    );

  const createTask = (text) => {
    const id = newId();
    setTasks((prev) => [
      ...prev,
      { id, text, done: false, description: "", subtasks: [] },
    ]);
    setTaskId(id);
  };

  return (
    <div className="py-8 px-4">
      <PageTitle subtitle="Tell us why you're stuck and get one small way in." className="mb-8">
        Get Started
      </PageTitle>

      <div className="mx-auto max-w-2xl px-4">
        <div className="card p-8">
          {!need ? (
            <NeedPicker />
          ) : (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-bold text-lg text-main">{need.title}</h2>
                <Link
                  to="/start"
                  className="text-xs text-soft hover:text-main shrink-0"
                >
                  ← Different reason
                </Link>
              </div>

              {done ? (
                <div className="flex flex-col items-center gap-3 py-4 text-center">
                  <p className="text-main">{DONE_MESSAGES[need.strategy]}</p>
                  <p className="text-sm text-soft">“{task?.text}”</p>
                  <div className="flex gap-2">
                    <Link
                      to="/hub"
                      className="button px-4 py-1.5 rounded text-sm"
                    >
                      Go to My Hub
                    </Link>
                    <Link
                      to="/start"
                      className="chip px-4 py-1.5 rounded text-sm hover:brightness-95"
                    >
                      Try another way
                    </Link>
                  </div>
                </div>
              ) : task || need.strategy === "breather" ? (
                <>
                  {task && (
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="text-main font-semibold truncate">
                        {task.text}
                      </span>
                      <button
                        type="button"
                        onClick={() => setTaskId(null)}
                        className="text-xs text-soft hover:text-main cursor-pointer shrink-0"
                      >
                        Change task
                      </button>
                    </div>
                  )}
                  <StrategyView
                    strategy={need.strategy}
                    task={task}
                    updateTask={updateTask}
                    onDone={() => setDone(true)}
                  />
                </>
              ) : (
                <TaskPicker
                  tasks={tasks}
                  onPick={setTaskId}
                  onCreate={createTask}
                />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Start;
