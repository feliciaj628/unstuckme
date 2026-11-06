import Chevron from "../ui/Chevron";

export default function Section({
  id,
  title,
  desc,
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
        className="w-full flex items-center justify-between p-6 cursor-pointer text-left hover:brightness-105 transition-all"
      >
        <div>
          <h2 className="font-bold text-lg text-main">{title}</h2>
          <p className="text-sm text-soft">{desc}</p>
        </div>
        <Chevron open={open} />
      </button>
      <div
        className={`grid transition-[grid-template-rows] duration-300 ease-in-out ${
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          {/* pt-1: headroom so the first row's selection ring and border
              aren't cut off by the overflow clip the collapse needs */}
          <div
            className={`px-6 pt-1 pb-6 transition-opacity duration-200 ${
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
