import { useCategories } from "../../providers/categories";
import { useCalm } from "../../providers/calm";
import { usePrefs } from "../../providers/prefs";
import { addCompletion, removeCompletion } from "../../utils/progress";
import { celebrate } from "../../utils/celebrate";
import {
  roundsOf,
  withRound,
  withoutRound,
  withoutRounds,
} from "../../utils/taskLog";

// shared check-off logic for hub goals and project tasks. list: the tasks
// being shown; setList(next): saves a new version of that list. each round
// (first check-off, stacked +1s, timed sessions) is one week completion
export function useCompleteTask({ list, setList, setProgress }) {
  const { categories } = useCategories();
  const calm = useCalm();
  const prefs = usePrefs();

  // logs one round: checks an open task off, or stacks another onto a
  // finished one (the +1 on a task done today, "Drink water ×3"). minutes:
  // time worked, for timed tasks
  const complete = (id, minutes = null) => {
    const task = list.find((t) => t.id === id);
    if (!task) return;
    const at = new Date().toISOString();
    setList(list.map((t) => (t.id === id ? withRound(t, { at, minutes }) : t)));
    setProgress((prev) => addCompletion(prev, task.category, categories, at));
    celebrate(
      { calm, prefs },
      { particleCount: 30, spread: 200, origin: { y: 0.8 } },
    );
  };

  // "Mark not done" (entryId omitted) reopens the task and takes back every
  // round; with an entryId only that round is undone (the last one reopens)
  const uncomplete = (id, entryId) => {
    const task = list.find((t) => t.id === id);
    if (!task?.done) return;
    const undone =
      entryId === undefined
        ? roundsOf(task)
        : roundsOf(task).filter((e) => e.id === entryId);
    setList(
      list.map((t) =>
        t.id === id
          ? entryId === undefined
            ? withoutRounds(t)
            : withoutRound(t, entryId)
          : t,
      ),
    );
    undone.forEach((e) =>
      setProgress((prev) =>
        removeCompletion(prev, task.category, categories, e.at),
      ),
    );
  };

  return { complete, uncomplete };
}
