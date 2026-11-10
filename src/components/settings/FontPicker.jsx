import { useEffect, useState } from "react";
import {
  FONTS,
  PREMIUM_FONTS,
  TEXT_SIZES,
  applyFont,
  applyTextSize,
  loadAllFontPreviews,
} from "../../lib/themes";
import Segmented from "./Segmented";

export default function FontPicker() {
  const [font, setFont] = useState(
    () => document.documentElement.dataset.font || "elegant",
  );
  const [textSize, setTextSize] = useState(
    () => document.documentElement.dataset.textSize || "default",
  );

  // the cards preview every font; fetch them once the picker shows
  useEffect(() => {
    loadAllFontPreviews();
  }, []);

  const pickFont = (id) => {
    setFont(id);
    applyFont(id);
  };
  const pickTextSize = (id) => {
    setTextSize(id);
    applyTextSize(id);
  };

  return (
    <>
      <Segmented
        label="Text size"
        options={TEXT_SIZES}
        value={textSize}
        onChange={pickTextSize}
      />
      {[
        ["free", FONTS.filter((f) => !PREMIUM_FONTS.includes(f.id))],
        ["premium", FONTS.filter((f) => PREMIUM_FONTS.includes(f.id))],
      ]
        .filter(([, list]) => list.length)
        .map(([group, list]) => (
          <div key={group}>
            {group === "premium" && (
              <div className="flex items-center gap-2 my-4">
                <span className="flex-1 border-t border-(--card-border)" />
                <span className="text-xs font-semibold text-soft uppercase tracking-wide">
                  Premium
                </span>
                <span className="flex-1 border-t border-(--card-border)" />
              </div>
            )}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {list.map((f) => {
                const active = font === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    data-font={f.id}
                    onClick={() => pickFont(f.id)}
                    className={`card p-3 text-left transition-all hover:brightness-110 ${
                      active ? "ring-2 ring-(--btn-bottom)" : ""
                    }`}
                  >
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="title-font text-lg text-main truncate">
                        {f.name}
                      </span>
                      {active && <span className="text-sm">✓</span>}
                    </span>
                    <span className="block text-xs text-soft font-(family-name:--font-body) truncate">
                      {f.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
    </>
  );
}
