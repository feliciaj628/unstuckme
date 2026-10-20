export default function Toggle({ on, onToggle, "aria-label": ariaLabel }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={ariaLabel}
      onClick={onToggle}
      className={`w-11 h-6 rounded-full px-0.5 flex items-center transition-colors cursor-pointer shrink-0 ${
        on ? "justify-end" : "chip justify-start"
      }`}
      style={
        on
          ? { background: "linear-gradient(180deg, var(--btn-top), var(--btn-bottom))" }
          : {}
      }
    >
      <span className="block w-5 h-5 rounded-full bg-white shadow" />
    </button>
  );
}
