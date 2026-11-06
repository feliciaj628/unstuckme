import Popover from "../ui/Popover";
import {
  LABELS,
  LAYOUT_OPTIONS,
  SECTION_GROUPS,
  SPACING_OPTIONS,
  WIDTH_OPTIONS,
} from "../../utils/hubLayout";

// one layout setting as a compact chip ("Width: Standard ▾"); its options
// open in a small menu, so Customize isn't a wall of buttons
function OptionChip({ label, options, value, onChange, hint }) {
  const current = options.find((o) => o.id === value);
  return (
    <Popover
      panelClassName="w-44"
      button={({ toggle, open }) => (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          className={`text-xs rounded-full px-3 py-1.5 cursor-pointer transition-colors ${
            open
              ? "pill-hover text-main"
              : "pill pill-hover text-soft hover:text-main"
          }`}
        >
          {label}:{" "}
          <span className="font-semibold text-main">{current?.label}</span>{" "}
          <span aria-hidden>▾</span>
        </button>
      )}
    >
      {({ close }) => (
        <div className="flex flex-col">
          {options.map((o) => (
            <button
              key={o.id}
              type="button"
              aria-pressed={value === o.id}
              onClick={() => {
                onChange(o.id);
                close();
              }}
              className={`text-left px-2 py-1.5 text-sm rounded cursor-pointer ${
                value === o.id
                  ? "pill font-semibold text-main"
                  : "hover:pill text-soft"
              }`}
            >
              {value === o.id ? "✓ " : ""}
              {o.label}
            </button>
          ))}
          {hint && <p className="px-2 pt-1.5 text-xs text-faint">{hint}</p>}
        </div>
      )}
    </Popover>
  );
}

// edit mode: visibility + width live here while Customize is on;
// drag handles appear on the cards. grid-rows morph animates the
// open/close instead of a pop-in. the clip needs overflow-hidden, so
// it gets side and bottom padding for the card's drop shadow (else
// the shadow is cut off flat and shows as dark squares under the
// rounded corners). negative margins cancel the padding so the
// layout doesn't move, and when closed the clip is 0px tall.
function HubCustomize({
  editMode,
  widthCls,
  widgets,
  toggleWidget,
  visibleCount,
  stripVisible,
  setStripVisible,
  width,
  setWidth,
  layout,
  setLayout,
  spacing,
  setSpacing,
  calmOn,
}) {
  return (
    <div
      // sits above the stats bar, so the open gap goes below it
      className={`grid mx-auto ${widthCls} px-4 transition-[grid-template-rows,margin] duration-300 ease-in-out ${
        editMode ? "grid-rows-[1fr] mb-4" : "grid-rows-[0fr]"
      }`}
    >
      <div
        className={`min-h-0 overflow-hidden -mx-8 px-8 ${editMode ? "pb-10 -mb-10" : ""}`}
      >
        <div
          className={`card px-5 py-3 transition-opacity duration-200 ${
            editMode ? "opacity-100" : "opacity-0"
          }`}
        >
          {/* grouped by what the card is for, not by column: long-term goals
            can sit in either column, so a column grouping would go stale */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4">
            {SECTION_GROUPS.map((group) => (
              <fieldset key={group.label} className="min-w-0">
                <legend className="text-xs font-semibold text-soft mb-1">
                  {group.label}
                </legend>
                <div className="flex flex-col">
                  {group.keys.map((key) =>
                    key === "strip" ? (
                      <label
                        key={key}
                        className="flex items-center gap-2 text-sm cursor-pointer rounded px-1 py-1 hover:chip"
                      >
                        <input
                          type="checkbox"
                          checked={stripVisible}
                          onChange={() => setStripVisible((v) => !v)}
                        />
                        Daily stats bar
                      </label>
                    ) : (
                      <label
                        key={key}
                        className="flex items-center gap-2 text-sm cursor-pointer rounded px-1 py-1 hover:chip"
                      >
                        <input
                          type="checkbox"
                          checked={!!widgets[key]}
                          onChange={() => toggleWidget(key)}
                          // the last card on the board stays (the quote
                          // under the title isn't a card)
                          disabled={
                            widgets[key] &&
                            key !== "quotes" &&
                            visibleCount <= 1
                          }
                        />
                        {LABELS[key]}
                      </label>
                    ),
                  )}
                </div>
              </fieldset>
            ))}
          </div>

          <div className="mt-4 pt-3 border-t border-(--field-border-lite) flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <OptionChip
                label="Width"
                options={WIDTH_OPTIONS}
                value={width}
                onChange={setWidth}
              />
              <OptionChip
                label="Columns"
                options={LAYOUT_OPTIONS}
                value={layout}
                onChange={setLayout}
                hint="Phones always show one column."
              />
              <OptionChip
                label="Spacing"
                options={SPACING_OPTIONS}
                value={spacing}
                onChange={setSpacing}
              />
            </div>
            <p className="text-xs text-faint">
              {calmOn
                ? "Editing your Calm Mode layout; your regular one is kept. "
                : ""}
              Drag a card's ⋮⋮ handle to move it.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default HubCustomize;
