import { useCategories } from "../../providers/categories";
import { usePrefs } from "../../providers/prefs";
import DrillSection from "./DrillSection";
import CategoriesPanel from "./CategoriesPanel";
import CompletionPanel from "./CompletionPanel";

// the completion switches, counted for the row summary
const COMPLETION_PREFS = [
  "confirmComplete",
  "confetti",
  "completionChime",
  "stacking",
];

// task categories + completion behaviour as two sub-pages of one section
export default function TasksSection({ open, onToggle }) {
  const { categories } = useCategories();
  const prefs = usePrefs();
  const onCount = COMPLETION_PREFS.filter((k) => prefs[k]).length;

  const views = [
    {
      id: "categories",
      title: "Categories",
      icon: (
        <>
          <path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7a1 1 0 0 1 .7.3l7.8 7.8a1 1 0 0 1 0 1.4l-7.7 7.7a1 1 0 0 1-1.4 0l-7.8-7.8a1 1 0 0 1-.3-.7z" />
          <circle cx="8" cy="8" r="1.3" />
        </>
      ),
      summary: `${categories.length} ${categories.length === 1 ? "category" : "categories"}`,
      render: () => <CategoriesPanel />,
    },
    {
      id: "completion",
      title: "Completion",
      icon: (
        <>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M8.5 12l2.5 2.5 4.5-5" />
        </>
      ),
      summary: `${onCount} of ${COMPLETION_PREFS.length} on`,
      render: () => <CompletionPanel />,
    },
  ];

  return (
    <DrillSection
      title="Tasks"
      icon="tasks"
      open={open}
      onToggle={onToggle}
      views={views}
    />
  );
}
