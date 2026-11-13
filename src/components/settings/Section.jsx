import Chevron from "../ui/Chevron";

// 24x24 line icons, one per section, drawn in the header's tinted tile
const ICONS = {
  theme: (
    <>
      <path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.9 1.8-1.9 0-.5-.2-.9-.5-1.3-.3-.3-.5-.8-.5-1.3 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4c0-4.3-4-7.7-9-7.7z" />
      <circle cx="7.5" cy="11" r="1" />
      <circle cx="10.5" cy="7" r="1" />
      <circle cx="15" cy="7.5" r="1" />
    </>
  ),
  fonts: <path d="M4 19l5-14 5 14M5.8 14h6.4M16 12.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM18.5 12v7" />,
  tasks: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M8.5 12l2.5 2.5 4.5-5" />
    </>
  ),
  checkins: (
    <>
      <rect x="4" y="5" width="16" height="15" rx="2" />
      <path d="M4 10h16M9 3v4M15 3v4" />
    </>
  ),
  calm: <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />,
  account: (
    <>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </>
  ),
};

export default function Section({
  id,
  title,
  icon,
  open,
  onToggle,
  children,
}) {
  return (
    // a row of the Settings page's shared card (Settings draws the card and
    // the dividers between sections)
    <div id={id} className="scroll-mt-4">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between px-6 py-4 cursor-pointer text-left hover:brightness-105 transition-all"
      >
        <span className="flex items-center gap-3">
          <span className="grid place-items-center w-5 h-5 text-main">
            <svg
              viewBox="0 0 24 24"
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {ICONS[icon]}
            </svg>
          </span>
          <h2 className="font-semibold text-base text-main">{title}</h2>
        </span>
        <Chevron open={open} />
      </button>
      <div
        className={`settings-motion grid transition-[grid-template-rows] duration-300 ease-in-out ${
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          {/* pt-1: headroom so the first row's selection ring and border
              aren't cut off by the overflow clip the collapse needs */}
          <div
            className={`settings-motion px-6 pt-1 pb-6 transition-opacity duration-300 ${
              open ? "opacity-100" : "opacity-0"
            }`}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
