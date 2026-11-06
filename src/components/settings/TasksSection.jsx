import { useState } from "react";
import Section from "./Section";
import CategoriesPanel from "./CategoriesPanel";
import CompletionPanel from "./CompletionPanel";

const TABS = [
  { id: "categories", name: "Categories" },
  { id: "completion", name: "Completion" },
];

// task categories + completion behaviour in one section; a tab switch shows
// one panel at a time
export default function TasksSection({ open, onToggle }) {
  const [tab, setTab] = useState("categories");

  return (
    <Section
      title="Tasks"
      desc="Your task categories and how checking off goals behaves."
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
      {tab === "categories" ? <CategoriesPanel /> : <CompletionPanel />}
    </Section>
  );
}
