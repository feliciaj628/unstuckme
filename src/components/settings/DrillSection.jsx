import { useState } from "react";
import Chevron from "../ui/Chevron";
import Section from "./Section";
import { AnimatedHeight, ViewSwap } from "./ViewSwap";

// a settings section that opens to one row per sub-page (icon, title, a
// summary of the current choice); a row swaps the section to that page, with
// a back button to the rows. views: [{ id, title, icon, summary, render }]
export default function DrillSection({ title, icon, open, onToggle, views }) {
  // null: the rows; a view id: that page
  const [view, setView] = useState(null);
  const current = views.find((v) => v.id === view);

  // reopening the section starts from the rows again
  const toggle = () => {
    if (!open) setView(null);
    onToggle();
  };

  return (
    <Section title={title} icon={icon} open={open} onToggle={toggle}>
      <AnimatedHeight>
        <ViewSwap viewKey={view ?? "rows"}>
          {current ? (
            <>
              <div className="flex flex-col items-start gap-2 mb-4">
                <button
                  type="button"
                  onClick={() => setView(null)}
                  className="flex items-center gap-1 pill pill-hover rounded-full pl-2 pr-3 py-1 text-xs text-soft cursor-pointer"
                >
                  <Chevron open={false} className="rotate-90!" />
                  {title}
                </button>
                <h3 className="mt-2 text-sm font-semibold text-main">
                  {current.title}
                </h3>
              </div>
              {current.render()}
            </>
          ) : (
            <div className="flex flex-col gap-2">
              {views.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setView(v.id)}
                  className="pill pill-hover rounded-xl w-full flex items-center gap-3 px-4 py-3 text-left cursor-pointer"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="w-5 h-5 shrink-0 text-main"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    {v.icon}
                  </svg>
                  <span className="font-medium text-sm text-main">
                    {v.title}
                  </span>
                  <span className="ml-auto text-xs text-soft truncate">
                    {v.summary}
                  </span>
                  <Chevron open={false} className="text-soft" />
                </button>
              ))}
            </div>
          )}
        </ViewSwap>
      </AnimatedHeight>
    </Section>
  );
}
