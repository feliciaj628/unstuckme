import { useEffect, useState } from "react";
import { loadAllFontPreviews } from "../../lib/themes";
import Section from "./Section";
import ColorPicker from "./ColorPicker";
import FontPicker from "./FontPicker";

const TABS = [
  { id: "colors", name: "Colors" },
  { id: "fonts", name: "Fonts" },
];

// colors + fonts in one section; a tab switch shows one picker at a time
export default function ThemeSection({ open, onToggle }) {
  const [tab, setTab] = useState("colors");
  const showFonts = open && tab === "fonts";

  // font cards preview every font; fetch them only once that tab shows
  useEffect(() => {
    if (showFonts) loadAllFontPreviews();
  }, [showFonts]);

  return (
    <Section
      title="Theme"
      desc="Colors and fonts; changes apply instantly and stick around."
      open={open}
      onToggle={onToggle}
    >
      <div role="tablist" className="flex gap-2 mb-4">
        {TABS.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${
                active ? "button" : "pill pill-hover text-soft"
              }`}
            >
              {t.name}
            </button>
          );
        })}
      </div>
      {tab === "colors" ? <ColorPicker /> : <FontPicker />}
    </Section>
  );
}
