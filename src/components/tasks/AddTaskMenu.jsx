import Popover from "../ui/Popover";
import TaskForm from "./TaskForm";

export default function AddTaskMenu({
  onAdd,
  label = "+ New Task",
  icon = false,
  align,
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
            className="button px-3 py-1 rounded text-sm cursor-pointer"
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
          onSubmit={(data) => {
            onAdd(data);
            close();
          }}
        />
      )}
    </Popover>
  );
}
