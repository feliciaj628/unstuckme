import { useState } from "react";
import TaskRow from "./TaskRow";
import AddTaskMenu from "./AddTaskMenu";
import ProjectGoalBar from "./ProjectGoalBar";
import { useCategories } from "../../providers/categories";
import { addCompletion, removeCompletion } from "../../utils/progress";
import { toTodayGoal } from "../../utils/projectToToday";

export default function ProjectDetail({
  project,
  setProjects,
  allProjects,
  tasks,
  setTasks,
  setProgress,
}) {
  const [pendingConfirmID, setPendingConfirmID] = useState(null);
  const { categories } = useCategories();

  const updateProjectTasks = (newTasks) => {
    setProjects(
      allProjects.map((p) =>
        p.id === project.id ? { ...p, tasks: newTasks } : p,
      ),
    );
  };

  const updateTask = (taskId, changes) => {
    updateProjectTasks(
      project.tasks.map((t) => (t.id === taskId ? { ...t, ...changes } : t)),
    );
  };

  const addTask = ({ text, category, difficulty, priority, timeEstimate, description }) => {
    updateProjectTasks([
      ...project.tasks,
      {
        id: Date.now(),
        text,
        category,
        difficulty,
        priority,
        timeEstimate,
        done: false,
        description: description || "",
        subtasks: [],
      },
    ]);
  };

  const requestComplete = (id) => setPendingConfirmID(id);
  const cancelComplete = () => setPendingConfirmID(null);

  // project completions count toward the week just like Hub ones
  const confirmComplete = (id) => {
    const task = project.tasks.find((t) => t.id === id);
    if (!task || task.done) return;
    const completedAt = new Date().toISOString();
    updateProjectTasks(
      project.tasks.map((t) =>
        t.id === id ? { ...t, done: true, completedAt } : t,
      ),
    );
    setProgress((prev) =>
      addCompletion(prev, task.category, categories, completedAt),
    );
    setPendingConfirmID(null);
  };

  const removeTask = (id) => {
    const task = project.tasks.find((t) => t.id === id);
    if (task?.done && task.completedAt) {
      setProgress((prev) =>
        removeCompletion(prev, task.category, categories, task.completedAt),
      );
    }
    updateProjectTasks(project.tasks.filter((t) => t.id !== id));
  };

  // copies the task (or a subtask, given its parent) into the main today
  // list (fresh id, always undone)
  const sendToToday = (item, parent) => {
    if (!setTasks) return;
    setTasks([
      ...tasks,
      { id: Date.now(), done: false, ...toTodayGoal(item, parent) },
    ]);
  };

  // subtasks are one level deep: the task's own subtasks are lifted to sit
  // right after it under the new parent. all fields are kept so promoting it
  // back restores the task. finished tasks can't be nested - their win is
  // already counted, and subtask checkboxes don't track that
  const nestTask = (taskId, parentId) => {
    const task = project.tasks.find((t) => t.id === taskId);
    if (!task || task.done || taskId === parentId) return;
    const { subtasks = [], ...fields } = task;
    updateProjectTasks(
      project.tasks
        .filter((t) => t.id !== taskId)
        .map((t) =>
          t.id === parentId
            ? { ...t, subtasks: [...t.subtasks, fields, ...subtasks] }
            : t,
        ),
    );
  };

  // back to a top-level task, placed right after its old parent
  const promoteSubtask = (parentId, subtaskId) => {
    const parent = project.tasks.find((t) => t.id === parentId);
    const sub = parent?.subtasks.find((s) => s.id === subtaskId);
    if (!sub) return;
    updateProjectTasks(
      project.tasks.flatMap((t) =>
        t.id === parentId
          ? [
              { ...t, subtasks: t.subtasks.filter((s) => s.id !== subtaskId) },
              { description: "", ...sub, subtasks: [] },
            ]
          : [t],
      ),
    );
  };

  return (
    <div>
      <ProjectGoalBar
        project={project}
        onChange={(changes) =>
          setProjects(
            allProjects.map((p) => (p.id === project.id ? { ...p, ...changes } : p)),
          )
        }
      />
      <div className="mb-3">
       <AddTaskMenu onAdd={addTask} />
      </div>

      <div className="flex flex-col gap-1.5">
        {project.tasks.map((task) => (
          <TaskRow
            key={task.id}
            task={task}
            pendingConfirmID={pendingConfirmID}
            requestComplete={requestComplete}
            confirmComplete={confirmComplete}
            cancelComplete={cancelComplete}
            removeTask={removeTask}
            updateTask={updateTask}
            sendToToday={sendToToday}
            nestTargets={project.tasks.filter((t) => t.id !== task.id)}
            onNest={nestTask}
            onPromoteSubtask={promoteSubtask}
            splitDoneSubtasks
          />
        ))}
      </div>
    </div>
  );
}
