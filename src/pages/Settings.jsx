import { useState } from "react";
import {
  THEMES,
  PREMIUM_THEMES,
  SEASONS,
  VARIANTS,
  FONTS,
  PREMIUM_FONTS,
  applyTheme,
  applyFont,
} from "../lib/themes";
import { useCategories } from "../providers/categories";
import { CALM_OPTIONS } from "../lib/themes";
import { useCalm, calmFlag } from "../providers/calm";
import { usePrefs } from "../providers/prefs";
import Toggle from "../components/ui/Toggle";
import Chevron from "../components/ui/Chevron";
import PageTitle from "../components/ui/PageTitle";

function Section({ title, desc, open, onToggle, children }) {
  return (
    <div className="card">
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

function CategoryManager({ open, onToggle }) {
  const { categories, emojis, addCategory, removeCategory, updateCategory } =
    useCategories();
  const [name, setName] = useState("");
  const [confirming, setConfirming] = useState(null);
  const [editing, setEditing] = useState(null); // category name being edited
  const [draftName, setDraftName] = useState("");
  const [draftEmoji, setDraftEmoji] = useState("");
  const [editError, setEditError] = useState("");

  const add = () => {
    if (!name.trim()) return;
    addCategory(name);
    setName("");
  };

  const startEdit = (c) => {
    setEditing(c);
    setDraftName(c);
    setDraftEmoji(emojis[c] || "");
    setEditError("");
    setConfirming(null);
  };

  const saveEdit = () => {
    if (updateCategory(editing, { name: draftName, emoji: draftEmoji })) {
      setEditing(null);
      setEditError("");
    } else {
      setEditError("Name can't be empty or a duplicate.");
    }
  };

  return (
    <Section
      title="Task categories"
      desc="Add or remove the categories used to group your tasks."
      open={open}
      onToggle={onToggle}
    >
      <div className="flex gap-2 mb-4">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
          placeholder="New category name"
          className="field px-3 py-1.5 text-sm flex-1 min-w-0"
        />
        <button
          onClick={add}
          className="button px-4 py-1.5 rounded text-sm cursor-pointer"
        >
          Add
        </button>
      </div>

      <ul className="flex flex-col gap-2">
        {categories.map((c) =>
          editing === c ? (
            <li key={c} className="pill px-3 py-2 flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <input
                  value={draftEmoji}
                  onChange={(e) => setDraftEmoji(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && saveEdit()}
                  aria-label="Category emoji"
                  className="field w-14 text-center px-1 py-1.5 text-sm"
                />
                <input
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && saveEdit()}
                  autoFocus
                  className="field px-3 py-1.5 text-sm flex-1 min-w-0"
                />
                <button
                  className="text-sm font-bold text-main underline"
                  onClick={saveEdit}
                >
                  Save
                </button>
                <button
                  className="text-sm text-soft underline"
                  onClick={() => setEditing(null)}
                >
                  Cancel
                </button>
              </div>
              {editError && <p className="text-xs text-red-500">{editError}</p>}
            </li>
          ) : (
            <li
              key={c}
              className="pill px-3 py-2 flex items-center justify-between"
            >
              <span className="text-sm text-main">
                {emojis[c] || "🏷️"} {c}
              </span>
              {confirming === c ? (
                <span className="flex gap-2 text-sm">
                  <span className="text-soft">Tasks become Uncategorized.</span>
                  <button
                    className="font-bold text-main underline"
                    onClick={() => {
                      removeCategory(c);
                      setConfirming(null);
                    }}
                  >
                    Delete
                  </button>
                  <button
                    className="text-soft underline"
                    onClick={() => setConfirming(null)}
                  >
                    Cancel
                  </button>
                </span>
              ) : (
                <span className="flex gap-1">
                  <button
                    className="text-sm text-soft hover:text-main underline px-2 py-1 -my-1 rounded-md cursor-pointer"
                    onClick={() => startEdit(c)}
                  >
                    Edit
                  </button>
                  <button
                    className="text-sm text-soft hover:text-main underline px-2 py-1 -my-1 rounded-md cursor-pointer"
                    onClick={() => setConfirming(c)}
                  >
                    Remove
                  </button>
                </span>
              )}
            </li>
          ),
        )}
        {categories.length === 0 && (
          <p className="text-sm text-soft italic">
            No categories. Tasks will be Uncategorized.
          </p>
        )}
      </ul>
    </Section>
  );
}

function CalmSection({ open, onToggle }) {
  const calm = useCalm();
  return (
    <Section
      title="Calm mode"
      desc="A quieter, simpler app: fewer things on screen, less motion."
      open={open}
      onToggle={onToggle}
    >
      <div className="flex items-center justify-between pill rounded-lg px-4 py-3 mb-3">
        <div>
          <p className="font-bold text-sm text-main">Calm mode</p>
          <p className="text-xs text-soft">
            Everything below turns on at once. Toggle options to fine-tune.
            My Hub keeps a separate layout for Calm Mode: turn it on, then use
            Customize on My Hub.
          </p>
        </div>
        <Toggle
          on={calm.on}
          onToggle={() => calm.setOn(!calm.on)}
          aria-label="Calm mode"
        />
      </div>

      {calm.on && (
        <div className="flex flex-col gap-2">
          {CALM_OPTIONS.map((opt) => (
            <div
              key={opt.id}
              className="flex items-center justify-between px-4 py-2"
            >
              <div>
                <p className="text-sm text-main">{opt.label}</p>
                <p className="text-xs text-soft">{opt.desc}</p>
              </div>
              <Toggle
                on={calmFlag(calm, opt.id)}
                onToggle={() => calm.setOption(opt.id, !calmFlag(calm, opt.id))}
                aria-label={opt.label}
              />
            </div>
          ))}
        </div>
      )}
    </Section>
  );
}

function TasksSection({ open, onToggle }) {
  const prefs = usePrefs();
  const calm = useCalm();
  // calm's simpler rows already check off instantly, whatever this says
  const overridden = calmFlag(calm, "simpleRows");
  return (
    <Section
      title="Tasks"
      desc="How checking off goals behaves."
      open={open}
      onToggle={onToggle}
    >
      <div className="flex items-center justify-between gap-4 pill rounded-lg px-4 py-3">
        <div>
          <p className="font-bold text-sm text-main">
            Confirm before completing
          </p>
          <p className="text-xs text-soft">
            {overridden
              ? "Calm mode's Simpler rows is on, so tasks check off instantly right now."
              : 'Show a "Mark done?" box when you check off a task.'}
          </p>
        </div>
        <Toggle
          on={prefs.confirmComplete}
          onToggle={() =>
            prefs.setPref("confirmComplete", !prefs.confirmComplete)
          }
          aria-label="Confirm before completing"
        />
      </div>
    </Section>
  );
}

function Settings() {
  const [theme, setTheme] = useState(
    () => document.documentElement.dataset.theme || "frost",
  );
  const [variant, setVariant] = useState(
    () => document.documentElement.dataset.variant || "balanced",
  );
  const [font, setFont] = useState(
    () => document.documentElement.dataset.font || "fun",
  );
  // sections start collapsed; each toggles independently
  const [open, setOpen] = useState({});
  const toggleSection = (key) =>
    setOpen((prev) => ({ ...prev, [key]: !prev[key] }));
  const pickTheme = (themeId, variantId = variant) => {
    setTheme(themeId);
    setVariant(variantId);
    applyTheme(themeId, variantId);
  };

  const pickFont = (id) => {
    setFont(id);
    applyFont(id);
  };

  return (
    <div className="py-8 px-4">
      <PageTitle subtitle="Make it yours.">Settings</PageTitle>

      <div className="mx-auto max-w-3xl px-4 flex flex-col gap-4">
        {/* Color theme */}
        <Section
          title="Color theme"
          desc="Pick a vibe; it applies instantly and sticks around."
          open={open.theme}
          onToggle={() => toggleSection("theme")}
        >
          {/* intensity bar, sticky so it stays in reach while scrolling themes */}
          <div className="sticky top-3 z-10 -mx-2 px-2 pb-3 mb-4 backdrop-blur-sm">
            <div className="card p-3 flex items-center gap-3 shadow-lg">
              <span className="text-xs font-semibold text-soft uppercase tracking-wide shrink-0">
                Intensity
              </span>
              <div className="flex gap-2 flex-1">
                {VARIANTS.map((v) => {
                  const active = variant === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => pickTheme(theme, v.id)}
                      className={`flex-1 py-1.5 rounded-lg text-sm transition-all ${
                        active ? "button" : "pill pill-hover text-soft"
                      }`}
                    >
                      {v.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          {(() => {
            const seasonal = new Set(SEASONS.flatMap((s) => s.themes));
            const main = THEMES.filter((t) => !seasonal.has(t.id));
            return [
              {
                id: "free",
                list: main.filter((t) => !PREMIUM_THEMES.includes(t.id)),
              },
              {
                id: "premium",
                label: "Premium",
                list: main.filter((t) => PREMIUM_THEMES.includes(t.id)),
              },
              ...SEASONS.map((s) => ({
                id: `season-${s.id}`,
                label: `${s.name} · Seasonal`,
                list: THEMES.filter((t) => s.themes.includes(t.id)),
              })),
            ];
          })()
            .filter(({ list }) => list.length)
            .map(({ id: group, label, list }) => (
              <div key={group}>
                {label && (
                  <div className="flex items-center gap-2 my-4">
                    <span className="flex-1 border-t border-(--card-border)" />
                    <span className="text-xs font-semibold text-soft uppercase tracking-wide">
                      {label}
                    </span>
                    <span className="flex-1 border-t border-(--card-border)" />
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {list.map((t) => {
                    const active = theme === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => pickTheme(t.id)}
                        className={`card p-4 flex items-center gap-3 text-left transition-all hover:brightness-110 ${
                          active ? "ring-2 ring-(--btn-bottom)" : ""
                        }`}
                      >
                        {/* mini preview of the theme */}
                        <span
                          className="relative w-12 h-12 rounded-lg shrink-0 overflow-hidden shadow-inner"
                          style={{ background: t.bg }}
                        >
                          <span
                            className="absolute inset-x-1.5 top-1.5 bottom-4 rounded-md"
                            style={{ background: t.card }}
                          />
                          <span
                            className="absolute right-1.5 bottom-1.5 w-4 h-2.5 rounded-sm"
                            style={{ background: t.button }}
                          />
                        </span>

                        <span className="flex-1">
                          <span className="block font-bold text-sm text-main leading-tight">
                            {t.name}
                          </span>
                          <span className="block text-xs text-soft">
                            {active ? "Currently applied" : "Tap to apply"}
                          </span>
                        </span>

                        {active && <span className="text-lg">✓</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
        </Section>

        {/* Fonts */}
        <Section
          title="Font style"
          desc="Change the title and body fonts across the whole app."
          open={open.font}
          onToggle={() => toggleSection("font")}
        >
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
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {list.map((f) => {
                    const active = font === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        data-font={f.id}
                        onClick={() => pickFont(f.id)}
                        className={`card p-4 text-left transition-all hover:brightness-110 ${
                          active ? "ring-2 ring-(--btn-bottom)" : ""
                        }`}
                      >
                        <span className="block title-font text-2xl text-main mb-1">
                          {f.name} · Aa Bb
                        </span>
                        <span className="block text-sm text-soft font-(family-name:--font-body)">
                          {f.desc}. The quick brown fox jumps over the lazy dog.
                        </span>
                        <span className="block text-xs text-soft mt-1">
                          {active ? "✓ Currently applied" : "Tap to apply"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
        </Section>

        {/* Task behavior */}
        <TasksSection
          open={open.tasks}
          onToggle={() => toggleSection("tasks")}
        />

        {/* Task categories */}
        <CategoryManager
          open={open.categories}
          onToggle={() => toggleSection("categories")}
        />

        {/* Calm mode */}
        <CalmSection open={open.calm} onToggle={() => toggleSection("calm")} />
      </div>
    </div>
  );
}

export default Settings;
