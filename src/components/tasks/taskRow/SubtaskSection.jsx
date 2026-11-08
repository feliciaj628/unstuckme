import Chevron from "../../ui/Chevron";
import AddTaskMenu from "../AddTaskMenu";
import SubtaskList from "./SubtaskList";

// expanded row's subtasks + "+ Subtask"; showDoneSubs lives in TaskRow so
// the "Done" area keeps its open state across collapse/expand
export default function SubtaskSection({
  task,
  updateTask,
  sendToToday,
  onPromoteSubtask,
  splitDoneSubtasks,
  showDoneSubs,
  setShowDoneSubs,
}) {
  const addSubtask = (data) => {
    updateTask(task.id, {
      subtasks: [...task.subtasks, { id: Date.now(), done: false, ...data }],
    });
  };

  const updateSubtask = (subtaskId, changes) => {
    updateTask(task.id, {
      subtasks: task.subtasks.map((s) =>
        s.id === subtaskId ? { ...s, ...changes } : s,
      ),
    });
  };

  const toggleSubtask = (subtaskId) => {
    updateTask(task.id, {
      subtasks: task.subtasks.map((s) =>
        s.id === subtaskId ? { ...s, done: !s.done } : s,
      ),
    });
  };

  const removeSubtask = (subtaskId) => {
    updateTask(task.id, {
      subtasks: task.subtasks.filter((s) => s.id !== subtaskId),
    });
  };

  const rowProps = {
    onToggle: toggleSubtask,
    updateSubtask,
    removeSubtask,
    onPromote:
      onPromoteSubtask &&
      ((subId) => onPromoteSubtask(task.id, subId)),
    sendToToday: sendToToday && ((sub) => sendToToday(sub, task)),
  };

  const renderLists = () => {
    if (!splitDoneSubtasks) {
      return (
        <SubtaskList
          subtasks={task.subtasks}
          onReorder={(subtasks) => updateTask(task.id, { subtasks })}
          {...rowProps}
        />
      );
    }
    const open = task.subtasks.filter((s) => !s.done);
    const done = task.subtasks.filter((s) => s.done);
    return (
      <>
        {/* reordering only shuffles open ones; done stay after */}
        <SubtaskList
          subtasks={open}
          onReorder={(next) =>
            updateTask(task.id, { subtasks: [...next, ...done] })
          }
          {...rowProps}
        />
        {done.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => setShowDoneSubs((o) => !o)}
              className="flex items-center gap-1.5 text-xs text-faint hover:text-main cursor-pointer w-fit"
            >
              <Chevron open={showDoneSubs} />
              Done ({done.length})
            </button>
            {showDoneSubs && (
              <div className="flex flex-col gap-1.5 opacity-70">
                <SubtaskList
                  subtasks={done}
                  onReorder={(next) =>
                    updateTask(task.id, { subtasks: [...open, ...next] })
                  }
                  {...rowProps}
                />
              </div>
            )}
          </div>
        )}
      </>
    );
  };

  return (
    <div className="flex flex-col gap-1.5">
      {renderLists()}

      <AddTaskMenu onAdd={addSubtask} label="+ Add subtask" quiet />
    </div>
  );
}
