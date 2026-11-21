import { useEffect, useRef, useState } from "react";
import TodayGoalsList, {
  ListViewActions,
} from "../components/tasks/TodayGoalsList";
import TodayStrip from "../components/hub/TodayStrip";
import CurrentFocus from "../components/tasks/CurrentFocus";
import PinnedStrategies from "../components/tasks/PinnedStrategies";
import PinnedLinks from "../components/tasks/PinnedLinks";
import PinnedChallenges from "../components/tasks/PinnedChallenges";
import FavoriteQuotes from "../components/tasks/FavoriteQuotes";
import LongGoals from "../components/hub/LongGoals";
import Reminders from "../components/hub/Reminders";
import HubCustomize from "../components/hub/HubCustomize";
import HubBoard from "../components/hub/HubBoard";
import HubQuote from "../components/hub/HubQuote";
import { useLocalList } from "../utils/localList";
import { useFavoriteStrategies } from "../utils/favoriteStrategies";
import { useFavoriteChallenges } from "../utils/favoriteChallenges";
import { useReminders } from "../utils/reminders";
import { useLongGoals } from "../utils/longGoals";
import {
  ProjectLinksContext,
  addProjectItemToToday,
  isInToday,
  todayLinkMap,
} from "../utils/projectLinks";
import SortableWidget from "../components/ui/SortableWidget";
import PageTitle from "../components/ui/PageTitle";
import { useCompleteTask } from "../components/tasks/useCompleteTask";
import { newId } from "../utils/ids";
import { loadFocus, saveFocus } from "../utils/focus";
import { useCalm } from "../providers/calm";
import { useProfileState } from "../utils/profileState";
import { parseWorkFor } from "../utils/taskTimer";
import {
  COLLAPSED_KEY,
  BOARD_KEYS,
  LABELS,
  LAYOUT_KEY,
  ORDER_KEY,
  STORAGE_KEY,
  SPACING_KEY,
  SPACING_OPTIONS,
  STRIP_KEY,
  WIDTH_KEY,
  WIDTH_OPTIONS,
  loadCollapsed,
  loadLayout,
  loadOrder,
  loadSpacing,
  loadStrip,
  loadWidgets,
  loadWidth,
} from "../utils/hubLayout";

function Hub({
  tasks,
  setTasks,
  projects,
  setProjects,
  progress,
  setProgress,
}) {
  const calm = useCalm();
  // which saved layout is live; Customize edits this one
  const profile = calm.on ? "calm" : "regular";
  const [widgets, setWidgets] = useProfileState(
    profile,
    STORAGE_KEY,
    loadWidgets,
  );
  const [order, setOrder] = useProfileState(profile, ORDER_KEY, loadOrder);
  const [width, setWidth] = useProfileState(
    profile,
    WIDTH_KEY,
    loadWidth,
    String,
  );
  const [layout, setLayout] = useProfileState(
    profile,
    LAYOUT_KEY,
    loadLayout,
    String,
  );
  const [spacing, setSpacing] = useProfileState(
    profile,
    SPACING_KEY,
    loadSpacing,
    String,
  );
  const [collapsed, setCollapsed] = useProfileState(
    profile,
    COLLAPSED_KEY,
    loadCollapsed,
  );
  const [editMode, setEditMode] = useState(false);
  const [stripVisible, setStripVisible] = useProfileState(
    profile,
    STRIP_KEY,
    loadStrip,
    String,
  );
  const longGoals = useLongGoals();
  // owned here (not in each widget) so the Hub can tell which are empty
  const pinnedLinks = useLocalList("hubLinks");
  const favoriteQuotes = useLocalList("hubQuotes");
  const customStrategies = useLocalList("customStrategies");
  const favoriteStrategies = useFavoriteStrategies();
  const favoriteChallenges = useFavoriteChallenges();
  const reminders = useReminders();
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
  // the Coming up section can be hidden from its header; View ▾ brings it back
  const [showUpcoming, setShowUpcoming] = useState(
    () => localStorage.getItem("listShowUpcoming") !== "false",
  );
  const changeShowUpcoming = (on) => {
    setShowUpcoming(on);
    localStorage.setItem("listShowUpcoming", String(on));
  };
  const widthCls = WIDTH_OPTIONS.find((o) => o.id === width).cls;
  // { id, source }: source is the widget that asked, so a goal shown in both
  // Current focus and Goals only gets one confirm overlay
  const [pendingConfirm, setPendingConfirm] = useState(null);
  // board cards shown: the last one can't be hidden (the quote under the
  // title isn't a card, so it doesn't count)
  const visibleCount = BOARD_KEYS.filter((k) => widgets[k]).length;
  // Customize: the quotes list opens from "✎ Edit quotes" under the title
  const [editingQuotes, setEditingQuotes] = useState(false);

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
    workMinutes,
    description,
    subtasks,
    focus,
    // a later day ("Tomorrow" in the add bar): waits in Coming up until then
    deferredUntil,
  }) => {
    const id = newId();
    setTasks([
      ...tasks,
      {
        id,
        text,
        category,
        difficulty,
        priority,
        timeEstimate,
        // "clean for 5 minutes" sets the work time, so the row gets a timer
        workMinutes: workMinutes || parseWorkFor(text),
        done: false,
        description: description || "",
        subtasks: subtasks || [],
        ...(deferredUntil ? { deferredUntil } : {}),
      },
    ]);
    if (focus) setFocusId(id);
    return id;
  };

  const cancelComplete = () => setPendingConfirm(null);

  const { complete, uncomplete } = useCompleteTask({
    list: tasks,
    setList: setTasks,
    setProgress,
  });
  const confirmComplete = (id, minutes = null) => {
    complete(id, minutes);
    setPendingConfirm(null);
  };

  const toggleWidget = (key) => {
    setWidgets((prev) =>
      prev[key] && BOARD_KEYS.includes(key) && visibleCount <= 1
        ? prev
        : { ...prev, [key]: !prev[key] },
    );
  };

  const completionPropsFor = (source) => ({
    pendingConfirmID:
      pendingConfirm?.source === source ? pendingConfirm.id : null,
    requestComplete: (id) => setPendingConfirm({ id, source }),
    confirmComplete,
    cancelComplete,
  });

  // project items sent to Today stay linked to their copy (done mirrors both
  // ways, see App.jsx); these add a linked copy and look links up
  const addFromProject = (project, item, parent) =>
    addProjectItemToToday(
      { projects, setProjects, tasks, setTasks },
      project.id,
      item,
      parent,
    );
  const inTodayOf = (item) => isInToday(item, tasks);
  const projectLinks = todayLinkMap(projects);

  const bodies = {
    goals: (
      <LongGoals
        editMode={editMode}
        goals={longGoals}
        projects={projects}
        setProjects={setProjects}
        tasks={tasks}
        setTasks={setTasks}
        addFromProject={addFromProject}
        inTodayOf={inTodayOf}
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
        addFromProject={addFromProject}
        inTodayOf={inTodayOf}
        focusId={focusId}
        setFocus={setFocus}
        groupBy={listGroupBy}
        layout={listLayout}
        showUpcoming={showUpcoming}
        onHideUpcoming={() => changeShowUpcoming(false)}
        pinArmed={pinArmed}
        onPinChange={setPinArmed}
        addInputRef={addInputRef}
        onUncomplete={uncomplete}
        profile={profile}
        {...completionPropsFor("list")}
      />
    ),
    strategies: (
      <PinnedStrategies
        editMode={editMode}
        favoriteStrategies={favoriteStrategies}
        customs={customStrategies}
      />
    ),
    challenges: (
      <PinnedChallenges editMode={editMode} favorites={favoriteChallenges} />
    ),
    links: <PinnedLinks editMode={editMode} list={pinnedLinks} />,
    reminders: <Reminders editMode={editMode} />,
  };

  const actions = {
    tasks: (
      <ListViewActions
        groupBy={listGroupBy}
        setGroupBy={setListGroupBy}
        layout={listLayout}
        setLayout={setListLayout}
        showUpcoming={showUpcoming}
        setShowUpcoming={changeShowUpcoming}
      />
    ),
  };

  // widgets with nothing in them shrink to one slim "+ Add" line outside
  // Customize (focus and today's list always have something to do)
  const empty = {
    goals:
      longGoals.items.length === 0 &&
      !projects.some((p) => p.isGoal && p.dueDate),
    strategies:
      favoriteStrategies.pinned.length === 0 &&
      customStrategies.items.length === 0,
    links: pinnedLinks.items.length === 0,
    reminders: reminders.items.length === 0,
    challenges: favoriteChallenges.pinned.length === 0,
  };

  // the slim empty widget whose "+ Add" was pressed: shown in full (with its
  // add form) until Customize closes
  const [addingKey, setAddingKey] = useState(null);

  const renderWidget = (key, { grouped = false } = {}) => (
    <SortableWidget
      key={key}
      id={key}
      title={LABELS[key]}
      actions={actions[key]}
      collapsed={!!collapsed[key]}
      onToggleCollapse={() => toggleCollapsed(key)}
      editMode={editMode}
      grouped={grouped}
      empty={!!empty[key]}
      expanded={addingKey === key}
      onAdd={() => {
        // "+ Add" opens that widget's add form, in Customize
        setEditMode(true);
        setAddingKey(key);
      }}
      className="h-full"
    >
      {bodies[key]}
    </SortableWidget>
  );

  const spacingOption = SPACING_OPTIONS.find((o) => o.id === spacing);

  return (
    // Today rows look up the project they were sent from ("📁 Thesis")
    <ProjectLinksContext.Provider value={projectLinks}>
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
          {/* today's quote sits under the title. in Customize a small
            "✎ Edit quotes" beside it opens the list, right where it shows */}
          {widgets.quotes && !(editMode && editingQuotes) && (
            <HubQuote
              items={favoriteQuotes.items}
              action={
                editMode && (
                  <button
                    type="button"
                    onClick={() => setEditingQuotes(true)}
                    className="chip rounded-full px-3 py-1 text-xs text-soft hover:text-main cursor-pointer"
                  >
                    ✎{" "}
                    {favoriteQuotes.items.length
                      ? "Edit quotes"
                      : "Add a quote"}
                    {favoriteQuotes.items.length > 0 && (
                      <span className="text-faint">
                        {" "}
                        ({favoriteQuotes.items.length})
                      </span>
                    )}
                  </button>
                )
              }
            />
          )}
          {widgets.quotes && editMode && editingQuotes && (
            <div className="mx-auto max-w-2xl -mt-4 mb-6 card px-5 py-4">
              <div className="flex items-baseline justify-between gap-3 mb-3">
                <p className="font-semibold text-xs text-soft uppercase tracking-wide">
                  Quotes under the title
                  <span className="normal-case tracking-normal font-normal text-faint">
                    {" "}
                    · one a day, ‹ › flips through them
                  </span>
                </p>
                <button
                  type="button"
                  onClick={() => setEditingQuotes(false)}
                  className="text-xs font-semibold text-soft hover:text-main cursor-pointer shrink-0"
                >
                  Close
                </button>
              </div>
              <FavoriteQuotes editMode list={favoriteQuotes} />
            </div>
          )}
        </div>
        {/* Edit layout sits right above the board, not beside the title */}
        <div className={`mx-auto ${widthCls} px-4 mb-2 flex justify-end`}>
          {editMode ? (
            <button
              type="button"
              onClick={() => {
                setEditMode(false);
                setAddingKey(null);
                setEditingQuotes(false);
              }}
              aria-expanded
              className="button px-3 py-1 rounded text-sm cursor-pointer"
            >
              Done
            </button>
          ) : (
            // pencil + label, not a gear: the gear means Settings
            <button
              type="button"
              onClick={() => setEditMode(true)}
              aria-expanded={false}
              className="pill pill-hover rounded-full pl-2.5 pr-3 py-1 text-xs text-soft hover:text-main flex items-center gap-1.5 cursor-pointer"
            >
              <svg
                viewBox="0 0 24 24"
                className="w-3.5 h-3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17v3z" />
                <path d="M14 8l2 2" />
              </svg>
              Edit layout
            </button>
          )}
        </div>

        <HubCustomize
          editMode={editMode}
          widthCls={widthCls}
          widgets={widgets}
          toggleWidget={toggleWidget}
          visibleCount={visibleCount}
          stripVisible={stripVisible}
          setStripVisible={setStripVisible}
          width={width}
          setWidth={setWidth}
          layout={layout}
          setLayout={setLayout}
          spacing={spacing}
          setSpacing={setSpacing}
          calmOn={calm.on}
        />
        {stripVisible && (
          // "None" spacing: the stats bar joins the top of the board's
          // block (.hub-strip in App.css)
          <div
            className={`mx-auto ${widthCls} px-4 ${
              spacingOption.joined ? "hub-joined hub-strip" : ""
            }`}
          >
            <TodayStrip progress={progress} />
          </div>
        )}

        <HubBoard
          order={order}
          setOrder={setOrder}
          layout={layout}
          widgets={widgets}
          widthCls={widthCls}
          spacing={spacingOption}
          underStrip={stripVisible}
          renderWidget={renderWidget}
        />
      </div>
    </ProjectLinksContext.Provider>
  );
}

export default Hub;
