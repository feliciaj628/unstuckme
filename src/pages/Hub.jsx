import { useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  useDroppable,
  useSensor,
  useSensors,
  closestCenter,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import TodayGoalsList, { ListViewActions } from "../components/tasks/TodayGoalsList";
import TodayStrip from "../components/hub/TodayStrip";
import CurrentFocus from "../components/tasks/CurrentFocus";
import PinnedStrategies from "../components/tasks/PinnedStrategies";
import PinnedLinks from "../components/tasks/PinnedLinks";
import FavoriteQuotes from "../components/tasks/FavoriteQuotes";
import LongGoals from "../components/hub/LongGoals";
import GoalNudge from "../components/hub/GoalNudge";
import { useLocalList } from "../utils/localList";
import SortableWidget from "../components/ui/SortableWidget";
import PageTitle from "../components/ui/PageTitle";
import { addCompletion, removeCompletion } from "../utils/progress";
import { loadFocus, saveFocus } from "../utils/focus";
import { useCategories } from "../providers/categories";
import { useCalm, calmFlag } from "../providers/calm";
import { profileKey, useProfileState } from "../utils/profileState";
import { currentCalm } from "../lib/themes";

// doing column vs glance column. long-term goals lead the doing column as a
// constant reminder, and are the one widget that can be dragged across to
// the other column; the rest reorder within their own
const MAIN = ["goals", "focus", "tasks"];
const SIDE = ["strategies", "links", "quotes"];
const ALL_KEYS = [...MAIN, ...SIDE];
// Customize panel checkboxes, grouped by purpose. "strip" (stats bar) and
// "nudge" (daily goal line) aren't cards. every key in ALL_KEYS must appear
// exactly once
const SECTION_GROUPS = [
  { label: "Top of page", keys: ["strip", "nudge"] },
  { label: "Your goals", keys: ["goals", "focus", "tasks"] },
  { label: "Saved for you", keys: ["strategies", "links", "quotes"] },
];
const MOVABLE = ["goals"];
// droppable ids for the columns themselves, so a movable widget can land in
// a column with no visible widgets
const COLUMN_DROP = { main: "col-main", side: "col-side" };

// widgets: nearest card in the allowed column. closestCenter always has a
// target, unlike pointerWithin, which reports none while the pointer crosses
// the gaps between cards; dnd-kit drops every sort transform when there's no
// target, so cards snapped back and forth
function collisionDetection(args) {
  const { active, droppableContainers, droppableRects, pointerCoordinates } =
    args;
  const colOf = (c) => c.data.current?.sortable?.containerId;
  const ownCol = active.data.current?.sortable?.containerId;
  // one-column layout: every widget reorders freely within the one list
  if (ownCol === "single" || !MOVABLE.includes(active.id) || !pointerCoordinates) {
    const col = ownCol;
    return closestCenter({
      ...args,
      droppableContainers: droppableContainers.filter((c) => colOf(c) === col),
    });
  }
  // movable: the column under the pointer (nearest box, so it also works
  // when the columns stack on phones), then the card in it nearest the
  // pointer vertically. the dragged card's own center is no use here: it's
  // as wide as the column it came from
  const { x, y } = pointerCoordinates;
  const dist = (col) => {
    const r = droppableRects.get(COLUMN_DROP[col]);
    if (!r) return Infinity;
    const dx = Math.max(r.left - x, 0, x - r.right);
    const dy = Math.max(r.top - y, 0, y - r.bottom);
    return Math.hypot(dx, dy);
  };
  const col = dist("main") <= dist("side") ? "main" : "side";
  const cards = droppableContainers.filter((c) => colOf(c) === col);
  if (cards.length === 0) {
    const own = droppableContainers.find((c) => c.id === COLUMN_DROP[col]);
    return own ? [{ id: own.id, data: { droppableContainer: own, value: 0 } }] : [];
  }
  return cards
    .map((c) => {
      const r = droppableRects.get(c.id);
      const value = r ? Math.abs(y - (r.top + r.height / 2)) : Infinity;
      return { id: c.id, data: { droppableContainer: c, value } };
    })
    .sort((a, b) => a.data.value - b.data.value);
}

function Column({ id, children }) {
  const { setNodeRef } = useDroppable({ id: COLUMN_DROP[id] });
  return (
    <div ref={setNodeRef} className="flex flex-col gap-6 min-w-0 min-h-24">
      {children}
    </div>
  );
}
const LABELS = {
  goals: "Long-term goals",
  focus: "Current focus",
  tasks: "Today's goals",
  strategies: "Favorite strategies",
  links: "Pinned links",
  quotes: "Favorite quotes",
};

const STORAGE_KEY = "hubWidgets";
const ORDER_KEY = "hubWidgetOrder";
const COLLAPSED_KEY = "hubCollapsed";
const STRIP_KEY = "hubStatsBar";

// stats bar: part of each layout. calm hides it by default; anyone who had
// switched calm's old "Hide the stats bar" setting off keeps seeing it
function loadStrip(profile) {
  const saved = localStorage.getItem(profileKey(STRIP_KEY, profile));
  if (saved === "true" || saved === "false") return saved === "true";
  return profile === "calm" ? currentCalm().options.hideStats === false : true;
}

// daily line naming one ongoing long-term goal; on by default in both layouts
const NUDGE_KEY = "hubGoalNudge";
function loadNudge(profile) {
  return localStorage.getItem(profileKey(NUDGE_KEY, profile)) !== "false";
}

// Calm Mode has its own saved Hub layout (see utils/profileState). until the
// user customizes it: just the pinned goal and today's list, in one compact
// column (the list's Goals/Completed sections start collapsed too, see
// TodayGoalsList)
const CALM_DEFAULT_WIDGETS = ["focus", "tasks"];

function readJson(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

function loadCollapsed(profile) {
  const saved = readJson(profileKey(COLLAPSED_KEY, profile));
  if (saved && typeof saved === "object" && !Array.isArray(saved)) {
    return Object.fromEntries(
      Object.entries(saved).filter(([k]) => ALL_KEYS.includes(k)),
    );
  }
  return {};
}

function loadWidgets(profile) {
  const defaults = Object.fromEntries(
    ALL_KEYS.map((k) => [
      k,
      profile === "calm" ? CALM_DEFAULT_WIDGETS.includes(k) : true,
    ]),
  );
  // saves can name widgets that have since been removed; drop those
  const saved = readJson(profileKey(STORAGE_KEY, profile)) || {};
  for (const k of ALL_KEYS) if (typeof saved[k] === "boolean") defaults[k] = saved[k];
  return defaults;
}

// saved as { main: [...], side: [...] } so a movable widget remembers its
// column. older saves were one flat array, column implied by the defaults.
// widgets added since the order was saved slot in at their default position
// (not the end), so a new widget shows up where it's meant to live
function loadOrder(profile) {
  const saved = readJson(profileKey(ORDER_KEY, profile));
  const placed = (key, col) =>
    Array.isArray(saved?.[col]) && saved[col].includes(key);
  const build = (col, defaults) => {
    const list = Array.isArray(saved)
      ? saved.filter((k) => defaults.includes(k))
      : Array.isArray(saved?.[col])
        ? saved[col].filter(
            (k) => defaults.includes(k) || MOVABLE.includes(k),
          )
        : [];
    if (!saved) return [...defaults];
    defaults.forEach((k, i) => {
      const elsewhere = ["main", "side"].some(
        (c) => c !== col && placed(k, c),
      );
      if (!list.includes(k) && !elsewhere) {
        list.splice(Math.min(i, list.length), 0, k);
      }
    });
    return list;
  };
  const two = { main: build("main", MAIN), side: build("side", SIDE) };
  // the one-column layout keeps its own order, so switching layouts never
  // scrambles the other. first time: the two columns stacked, main first
  const stacked = [...two.main, ...two.side];
  const single = Array.isArray(saved?.single)
    ? [...new Set(saved.single.filter((k) => ALL_KEYS.includes(k)))]
    : [...stacked];
  stacked.forEach((k, i) => {
    if (!single.includes(k)) single.splice(Math.min(i, single.length), 0, k);
  });
  return { ...two, single };
}

const WIDTH_OPTIONS = [
  { id: "compact", label: "Compact", cls: "max-w-3xl" },
  { id: "standard", label: "Standard", cls: "max-w-5xl" },
  { id: "wide", label: "Wide", cls: "max-w-7xl" },
];
const WIDTH_KEY = "hubWidth";

function loadWidth(profile) {
  const saved = localStorage.getItem(profileKey(WIDTH_KEY, profile));
  if (WIDTH_OPTIONS.some((o) => o.id === saved)) return saved;
  return profile === "calm" ? "compact" : "standard";
}

const LAYOUT_OPTIONS = [
  { id: "two", label: "Two" },
  { id: "single", label: "One" },
];
const LAYOUT_KEY = "hubLayout";

function loadLayout(profile) {
  const saved = localStorage.getItem(profileKey(LAYOUT_KEY, profile));
  if (saved === "single" || saved === "two") return saved;
  return profile === "calm" ? "single" : "two";
}

function Hub({ tasks, setTasks, projects, setProjects, progress, setProgress }) {
  const calm = useCalm();
  // which saved layout is live; Customize edits this one
  const profile = calm.on ? "calm" : "regular";
  const [widgets, setWidgets] = useProfileState(profile, STORAGE_KEY, loadWidgets);
  const [order, setOrder] = useProfileState(profile, ORDER_KEY, loadOrder);
  const [width, setWidth] = useProfileState(profile, WIDTH_KEY, loadWidth, String);
  const [layout, setLayout] = useProfileState(profile, LAYOUT_KEY, loadLayout, String);
  const [collapsed, setCollapsed] = useProfileState(profile, COLLAPSED_KEY, loadCollapsed);
  const [editMode, setEditMode] = useState(false);
  const [stripVisible, setStripVisible] = useProfileState(profile, STRIP_KEY, loadStrip, String);
  const [nudgeVisible, setNudgeVisible] = useProfileState(profile, NUDGE_KEY, loadNudge, String);
  const ongoingGoals = useLocalList("longGoals");
  const toggleCollapsed = (key) =>
    setCollapsed((c) => ({ ...c, [key]: !c[key] }));
  const [focusId, setFocusId] = useState(loadFocus);
  // armed by "or add one" in Current focus: the next goal gets pinned
  const [pinArmed, setPinArmed] = useState(false);
  const addInputRef = useRef(null);
  const [listGroupBy, setListGroupBy] = useState(
    () => localStorage.getItem("listGroupBy") || "category",
  );
  const [listLayout, setListLayout] = useState(
    () => localStorage.getItem("listLayout") || "stacked",
  );
  const { categories } = useCategories();
  const widthCls = WIDTH_OPTIONS.find((o) => o.id === width).cls;
  // { id, source }: source is the widget that asked, so a goal shown in both
  // Current focus and Goals only gets one confirm overlay
  const [pendingConfirm, setPendingConfirm] = useState(null);
  const visibleCount = Object.values(widgets).filter(Boolean).length;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  useEffect(() => {
    saveFocus(focusId);
  }, [focusId]);

  const setFocus = (taskId) => setFocusId(taskId);

  const requestAddFocus = () => {
    setPinArmed(true);
    setCollapsed((c) => ({ ...c, tasks: false }));
    requestAnimationFrame(() => addInputRef.current?.focus());
  };

  const addGoal = ({
    text,
    category,
    difficulty,
    priority,
    timeEstimate,
    description,
    subtasks,
    focus,
  }) => {
    const id = Date.now();
    setTasks([
      ...tasks,
      {
        id,
        text,
        category,
        difficulty,
        priority,
        timeEstimate,
        done: false,
        description: description || "",
        subtasks: subtasks || [],
      },
    ]);
    if (focus) setFocusId(id);
  };

  const awardSticker = (category, completedAt) => {
    setProgress((prev) =>
      addCompletion(prev, category, categories, completedAt),
    );
  };

  const cancelComplete = () => setPendingConfirm(null);

  const confirmComplete = (id) => {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    const completedAt = new Date().toISOString();
    setTasks(
      tasks.map((t) => (t.id === id ? { ...t, done: true, completedAt } : t)),
    );
    awardSticker(task.category, completedAt);
    if (!calmFlag(calm, "reduceMotion"))
      confetti({ particleCount: 30, spread: 200, origin: { y: 0.8 } });
    setPendingConfirm(null);
  };

  const removeSticker = (category, completedAt) => {
    setProgress((prev) =>
      removeCompletion(prev, category, categories, completedAt),
    );
  };

  // the ⋯ menu's "Mark not done" on a finished task
  const uncomplete = (id) => {
    const task = tasks.find((t) => t.id === id);
    if (!task || !task.done) return;
    setTasks(
      tasks.map((t) =>
        t.id === id ? { ...t, done: false, completedAt: undefined } : t,
      ),
    );
    if (task.completedAt) removeSticker(task.category, task.completedAt);
  };

  const toggleWidget = (key) => {
    setWidgets((prev) =>
      prev[key] && visibleCount <= 1 ? prev : { ...prev, [key]: !prev[key] },
    );
  };

  const columnOf = (o, id) =>
    id === COLUMN_DROP.main || o.main.includes(id)
      ? "main"
      : id === COLUMN_DROP.side || o.side.includes(id)
        ? "side"
        : null;

  // the layout before a drag, restored if it's cancelled (Esc) after
  // onDragOver already moved a widget across
  const orderBeforeDrag = useRef(null);
  // widget being dragged: drawn in a DragOverlay that follows the pointer at
  // its original size. without it a widget moved across columns re-sizes to
  // the new column but stays anchored to its old left edge, off the pointer
  const [draggingWidget, setDraggingWidget] = useState(null);
  const onDragStart = ({ active }) => {
    orderBeforeDrag.current = order;
    if (ALL_KEYS.includes(active.id)) setDraggingWidget(active.id);
  };
  const onDragCancel = () => {
    setDraggingWidget(null);
    if (orderBeforeDrag.current) setOrder(orderBeforeDrag.current);
  };

  // a movable widget joins the other column while it's still being dragged,
  // so that column makes room and the card never snaps back to its origin
  const onDragOver = ({ active, over }) => {
    if (!over || layout === "single" || !MOVABLE.includes(active.id)) return;
    setOrder((prev) => {
      const from = columnOf(prev, active.id);
      const to = columnOf(prev, over.id);
      if (!from || !to || from === to) return prev;
      const target = prev[to];
      const at = target.includes(over.id) ? target.indexOf(over.id) : target.length;
      return {
        ...prev,
        [from]: prev[from].filter((k) => k !== active.id),
        [to]: [...target.slice(0, at), active.id, ...target.slice(at)],
      };
    });
  };

  const onDragEnd = ({ active, over }) => {
    orderBeforeDrag.current = null;
    setDraggingWidget(null);
    if (!over || active.id === over.id) return;
    if (!ALL_KEYS.includes(active.id)) return;
    // column changes already happened in onDragOver; this only reorders
    setOrder((prev) => {
      const col = layout === "single" ? "single" : columnOf(prev, active.id);
      if (!col) return prev;
      const list = prev[col];
      const a = list.indexOf(active.id);
      const b = list.indexOf(over.id);
      if (b === -1) return prev;
      return { ...prev, [col]: arrayMove(list, a, b) };
    });
  };

  const completionPropsFor = (source) => ({
    pendingConfirmID:
      pendingConfirm?.source === source ? pendingConfirm.id : null,
    requestComplete: (id) => setPendingConfirm({ id, source }),
    confirmComplete,
    cancelComplete,
  });

  const bodies = {
    goals: (
      <LongGoals
        editMode={editMode}
        ongoing={ongoingGoals}
        projects={projects}
        setProjects={setProjects}
        tasks={tasks}
        setTasks={setTasks}
      />
    ),
    focus: (
      <CurrentFocus
        tasks={tasks}
        focusId={focusId}
        setFocus={setFocus}
        onRequestAdd={requestAddFocus}
        {...completionPropsFor("focus")}
      />
    ),
    tasks: (
      <TodayGoalsList
        key={profile}
        tasks={tasks}
        setTasks={setTasks}
        setProgress={setProgress}
        addGoal={addGoal}
        projects={projects}
        focusId={focusId}
        setFocus={setFocus}
        groupBy={listGroupBy}
        layout={listLayout}
        pinArmed={pinArmed}
        onPinChange={setPinArmed}
        addInputRef={addInputRef}
        onUncomplete={uncomplete}
        profile={profile}
        {...completionPropsFor("list")}
      />
    ),
    strategies: <PinnedStrategies editMode={editMode} />,
    links: <PinnedLinks editMode={editMode} />,
    quotes: <FavoriteQuotes editMode={editMode} />,
  };

  const actions = {
    tasks: (
      <ListViewActions
        groupBy={listGroupBy}
        setGroupBy={setListGroupBy}
        layout={listLayout}
        setLayout={setListLayout}
      />
    ),
  };

  const renderWidget = (key) => (
    <SortableWidget
      key={key}
      id={key}
      title={LABELS[key]}
      actions={actions[key]}
      collapsed={!!collapsed[key]}
      onToggleCollapse={() => toggleCollapsed(key)}
      editMode={editMode}
      className="h-full"
    >
      {bodies[key]}
    </SortableWidget>
  );

  const mainVisible = order.main.filter((key) => widgets[key]);
  const sideVisible = order.side.filter((key) => widgets[key]);
  const singleVisible = order.single.filter((key) => widgets[key]);

  return (
    <div className="py-8 px-4">
      <div className={`mx-auto ${widthCls} mb-0 px-4`}>
        <PageTitle
          subtitle={new Date().toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}
        >
          My Hub
        </PageTitle>
      </div>

      {/* stats bar with Customize at its right end; when the bar is hidden
          the button keeps its spot on the right. on phones the button sits
          first, right under the title, and the bar takes the full row below.
          min width: "Done" is shorter, and the bar shouldn't jump on toggle */}
      <div
        className={`mx-auto ${widthCls} px-4 flex flex-wrap items-center gap-3`}
      >
        {stripVisible && (
          <div className="basis-full sm:basis-0 flex-1 min-w-0">
            <TodayStrip progress={progress} />
          </div>
        )}
        <button
          type="button"
          onClick={() => setEditMode((e) => !e)}
          aria-expanded={editMode}
          className="button px-3 py-1 rounded text-sm cursor-pointer ml-auto shrink-0 min-w-24 order-first sm:order-none"
        >
          {editMode ? "Done" : "Customize"}
        </button>
      </div>

      {nudgeVisible && ongoingGoals.items.length > 0 && (
        <div className={`mx-auto ${widthCls} px-4 mt-3`}>
          <div className="px-5">
            <GoalNudge goals={ongoingGoals.items} />
          </div>
        </div>
      )}

      {/* edit mode: visibility + width live here while Customize is on;
          drag handles appear on the cards. grid-rows morph animates the
          open/close instead of a pop-in. the clip needs overflow-hidden, so
          it gets side and bottom padding for the card's drop shadow (else
          the shadow is cut off flat and shows as dark squares under the
          rounded corners). negative margins cancel the padding so the
          layout doesn't move, and when closed the clip is 0px tall. */}
      <div
        className={`grid mx-auto ${widthCls} px-4 transition-[grid-template-rows,margin] duration-300 ease-in-out ${
          editMode ? "grid-rows-[1fr] mt-4" : "grid-rows-[0fr]"
        }`}
      >
        <div className={`min-h-0 overflow-hidden -mx-8 px-8 ${editMode ? "pb-10 -mb-10" : ""}`}>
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
                    key === "strip" || key === "nudge" ? (
                      <label
                        key={key}
                        className="flex items-center gap-2 text-sm cursor-pointer rounded px-1 py-1 hover:chip"
                      >
                        <input
                          type="checkbox"
                          checked={key === "strip" ? stripVisible : nudgeVisible}
                          onChange={() =>
                            key === "strip"
                              ? setStripVisible((v) => !v)
                              : setNudgeVisible((v) => !v)
                          }
                        />
                        {key === "strip" ? "Daily stats bar" : "Daily goal reminder"}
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
                          disabled={widgets[key] && visibleCount <= 1}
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
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-soft">Page width</span>
                <div className="flex gap-1 w-56">
                  {WIDTH_OPTIONS.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => setWidth(o.id)}
                      aria-pressed={width === o.id}
                      className={`flex-1 text-xs px-2 py-1.5 rounded-lg cursor-pointer transition-colors ${
                        width === o.id
                          ? "pill font-semibold text-main"
                          : "text-soft pill-hover"
                      }`}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>
              {/* phones are always one column; this applies on wide screens */}
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-soft">Columns</span>
                <div className="flex gap-1 w-32">
                  {LAYOUT_OPTIONS.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => setLayout(o.id)}
                      aria-pressed={layout === o.id}
                      className={`flex-1 text-xs px-2 py-1.5 rounded-lg cursor-pointer transition-colors ${
                        layout === o.id
                          ? "pill font-semibold text-main"
                          : "text-soft pill-hover"
                      }`}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <p className="text-xs text-faint">
              {calm.on
                ? "Editing your Calm Mode layout; your regular one is kept. "
                : ""}
              Drag a card's ⋮⋮ handle to move it.
            </p>
          </div>
          </div>
        </div>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={collisionDetection}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={onDragCancel}
      >
        {layout === "single" ? (
          <div className={`flex flex-col gap-6 mx-auto ${widthCls} px-4 mt-6`}>
            <SortableContext
              id="single"
              items={singleVisible}
              strategy={verticalListSortingStrategy}
            >
              {singleVisible.map(renderWidget)}
            </SortableContext>
          </div>
        ) : (
          <div
            className={`grid grid-cols-1 lg:grid-cols-[2fr_1fr] items-start gap-6 mx-auto ${widthCls} px-4 mt-6`}
          >
            <Column id="main">
              <SortableContext
                id="main"
                items={mainVisible}
                strategy={verticalListSortingStrategy}
              >
                {mainVisible.map(renderWidget)}
              </SortableContext>
            </Column>
            <Column id="side">
              <SortableContext
                id="side"
                items={sideVisible}
                strategy={verticalListSortingStrategy}
              >
                {sideVisible.map(renderWidget)}
              </SortableContext>
            </Column>
          </div>
        )}
        <DragOverlay>
          {draggingWidget && (
            // a static copy of the header: the live card stays in place as
            // the drop placeholder, and its body (forms, popovers) shouldn't
            // render twice
            <div className="card shadow-xl px-6 py-5 flex items-center justify-between gap-2 cursor-grabbing">
              <h2 className="font-bold text-lg text-main truncate">
                {LABELS[draggingWidget]}
              </h2>
              <span className="text-faint" aria-hidden="true">⠿</span>
            </div>
          )}
        </DragOverlay>
      </DndContext>
    </div>
  );
}

export default Hub;
