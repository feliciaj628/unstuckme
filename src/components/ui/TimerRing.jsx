// a ring that empties as time runs out, so the time left can be seen at a
// glance instead of read ("12:34" is easy to misjudge with time blindness).
// `left` / `total` in seconds; children render in the middle (e.g. the
// clock). each tick glides over one second; Calm Mode's motion squash and
// reduced-motion settings make that instant (see App.css)
export default function TimerRing({
  left,
  total,
  size = 160,
  stroke,
  className = "",
  children,
}) {
  const width = stroke ?? Math.max(2, Math.round(size / 12));
  const r = (size - width) / 2;
  const circumference = 2 * Math.PI * r;
  const fraction = total > 0 ? Math.min(1, Math.max(0, left / total)) : 0;
  return (
    <span
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="absolute inset-0 -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--field-border-lite)"
          strokeOpacity="0.45"
          strokeWidth={width}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--btn-bottom)"
          strokeWidth={width}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - fraction)}
          className="timer-ring-arc"
        />
      </svg>
      {children && <span className="relative">{children}</span>}
    </span>
  );
}
