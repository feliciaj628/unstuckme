// difficulty as a 1-3 dot gauge - distinct from priority's emoji+word
const DIFF_FILL = { Easy: 1, Medium: 2, Hard: 3 };
const DIFF_TONE = {
  Easy: "bg-green-400",
  Medium: "bg-violet-400",
  Hard: "bg-pink-400",
};

export function DiffDots({ level }) {
  const n = DIFF_FILL[level] || 0;
  return (
    <span className="inline-flex items-center gap-0.5">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className={`w-1.5 h-1.5 rounded-full ${
            i < n ? DIFF_TONE[level] : "bg-(--text-faint)/30"
          }`}
        />
      ))}
    </span>
  );
}

export function GripIcon() {
  return (
    <svg viewBox="0 0 10 16" className="w-3 h-4" fill="currentColor">
      <circle cx="2" cy="2" r="1.5" />
      <circle cx="8" cy="2" r="1.5" />
      <circle cx="2" cy="8" r="1.5" />
      <circle cx="8" cy="8" r="1.5" />
      <circle cx="2" cy="14" r="1.5" />
      <circle cx="8" cy="14" r="1.5" />
    </svg>
  );
}
