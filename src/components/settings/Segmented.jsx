// a compact labelled segmented control (Intensity, Text size): sized to its
// labels, a soft accent tint for the active option
export default function Segmented({ label, options, value, onChange }) {
  return (
    <div className="flex items-center gap-3 mb-5">
      <span className="text-xs text-soft shrink-0">{label}</span>
      <div
        role="radiogroup"
        aria-label={label}
        className="inline-flex flex-wrap gap-0.5 pill rounded-full p-0.5"
      >
        {options.map((o) => {
          const active = value === o.id;
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(o.id)}
              className={`px-3 py-0.5 rounded-full text-xs whitespace-nowrap cursor-pointer transition-all ${
                active
                  ? "bg-(--btn-bottom)/25 text-main font-medium"
                  : "text-soft hover:text-main"
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
