import Popover from "../ui/Popover";
import TaskForm from "./TaskForm";

export default function AddTaskMenu({
  onAdd,
  label = "+ New Task",
  icon = false,
  align,
  // projects: the form offers a due date
  showDue = false,
  // a small text link instead of a button (e.g. "+ Add subtask")
  quiet = false,
}) {
  return (
    <Popover
      align={align}
      button={({ toggle }) =>
        icon ? (
          <button
            type="button"
            onClick={toggle}
            title={label}
            aria-label={label}
            className="button w-6 h-6 rounded-full text-sm leading-none cursor-pointer flex items-center justify-center"
          >
            +
          </button>
        ) : (
          <button
            type="button"
            onClick={toggle}
            className={
              quiet
                ? "self-start px-1 text-xs text-soft hover:text-main cursor-pointer"
                : "button px-3 py-1 rounded text-sm cursor-pointer"
            }
          >
            {label}
          </button>
        )
      }
      panelClassName="w-64"
    >
      {({ close }) => (
        <TaskForm
          submitLabel="Add"
          showDue={showDue}
          onSubmit={(data) => {
            onAdd(data);
            close();
          }}
        />
      )}
    </Popover>
  );
}
