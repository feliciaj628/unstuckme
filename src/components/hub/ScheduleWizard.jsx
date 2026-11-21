import { useEffect, useRef, useState } from "react";
import { REMIND_OPTIONS, reminderCadence } from "../../utils/goalDates";
import {
  DEFAULT_SESSION_MINUTES,
  EVERY_OPTIONS,
  START_OPTIONS,
  newAutoAdd,
  sessionText,
} from "../../utils/goalAutoAdd";

// "Help me schedule" on a dated long-term goal: the reminder and auto add
// settings from a goal's edit view, asked one question at a time. answers start
// from the goal's current settings; nothing changes until Save. shown as a
// modal in front of the page while mounted.
// project: the goal in a project's shape; auto: its auto add config or null
// onSave({ remindDays, auto }): auto null turns auto add off

const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);

// selected reads like the other pickers (Hub Customize, goal kind): a quiet
// pill and a check, not the bright primary button
function Choice({ selected, onClick, children, hint }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`text-left rounded-md px-3 py-1.5 text-sm cursor-pointer transition-colors ${
        selected ? "pill font-semibold text-main" : "text-soft pill-hover"
      }`}
    >
      {selected ? "✓ " : ""}
      {children}
      {hint && <span className="block text-xs text-faint font-normal">{hint}</span>}
    </button>
  );
}

export default function ScheduleWizard({ project, auto, onSave, onCancel }) {
  const dialogRef = useRef(null);
  useEffect(() => {
    const d = dialogRef.current;
    d.showModal();
    return () => d.close();
  }, []);
  const [remindDays, setRemindDays] = useState(project.remindDays ?? null);
  // every: null = don't auto add
  const [every, setEvery] = useState(auto ? auto.every || 1 : null);
  const [mode, setMode] = useState(auto?.mode || "step");
  const [text, setText] = useState(auto?.text || "");
  const [minutes, setMinutes] = useState(auto?.minutes ?? DEFAULT_SESSION_MINUTES);
  const [startDays, setStartDays] = useState(auto ? auto.startDays : 14);
  const [step, setStep] = useState("remind");

  const order = ["remind", "often", ...(every ? ["what", "start"] : []), "review"];
  const index = order.indexOf(step);
  const next = () => setStep(order[index + 1]);
  const back = () => (index === 0 ? onCancel() : setStep(order[index - 1]));
  // picking an answer moves on; the question after "often" depends on it
  const pickEvery = (v) => {
    setEvery(v);
    setStep(v ? "what" : "review");
  };
  const hasSteps = project.tasks.some((t) => !t.done);

  const config = every && {
    ...(auto || newAutoAdd()),
    mode,
    text: mode === "session" ? text : auto?.text || "",
    minutes: mode === "session" ? minutes : auto?.minutes ?? DEFAULT_SESSION_MINUTES,
    every,
    startDays,
  };

  const everyLabel = EVERY_OPTIONS.find((o) => o.id === every)?.label;
  const startLabel = START_OPTIONS.find((o) => o.days === startDays)?.label;
  const what =
    mode === "session"
      ? `"${sessionText({ text }, project)}"${minutes ? ` (${minutes} min)` : ""}`
      : "the next step";

  let body;
  if (step === "remind") {
    body = (
      <>
        <p className="text-sm text-main">Want email reminders before it's due?</p>
        <div className="flex flex-col gap-1.5">
          {REMIND_OPTIONS.map((o) => (
            <Choice
              key={String(o.days)}
              selected={remindDays === o.days}
              onClick={() => {
                setRemindDays(o.days);
                next();
              }}
            >
              {o.days == null ? "No thanks" : `Yes, starting ${lower(o.label)}`}
            </Choice>
          ))}
        </div>
      </>
    );
  } else if (step === "often") {
    body = (
      <>
        <p className="text-sm text-main">
          Should I put work for this in Today's goals for you?
        </p>
        <div className="flex flex-col gap-1.5">
          <Choice selected={!every} onClick={() => pickEvery(null)}>
            No, I'll add it myself
          </Choice>
          {EVERY_OPTIONS.map((o) => (
            <Choice key={o.id} selected={every === o.id} onClick={() => pickEvery(o.id)}>
              {o.label}
            </Choice>
          ))}
        </div>
      </>
    );
  } else if (step === "what") {
    body = (
      <>
        <p className="text-sm text-main">What should I add?</p>
        <div className="flex flex-col gap-1.5">
          <Choice
            selected={mode === "step"}
            onClick={() => {
              setMode("step");
              next();
            }}
            hint={hasSteps ? null : "No steps yet. Add some with ✎ first."}
          >
            The next step
          </Choice>
          <Choice selected={mode === "session"} onClick={() => setMode("session")}>
            A work session
          </Choice>
        </div>
        {mode === "session" && (
          <div className="flex items-center gap-1.5 flex-wrap text-xs text-soft">
            called
            <input
              className="field px-1.5 py-0.5 text-xs flex-1 min-w-32"
              placeholder={`Work on ${project.name}`}
              aria-label="Session task"
              maxLength={200}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            for
            <input
              type="number"
              min={1}
              max={480}
              step={5}
              className="field px-1.5 py-0.5 text-xs w-14"
              aria-label="Minutes"
              value={minutes ?? ""}
              onChange={(e) =>
                setMinutes(
                  e.target.value === ""
                    ? null
                    : Math.min(480, Math.max(1, Number(e.target.value))),
                )
              }
            />
            min
            <button
              type="button"
              onClick={next}
              className="button px-3 py-1 rounded text-xs cursor-pointer ml-auto"
            >
              Next
            </button>
          </div>
        )}
      </>
    );
  } else if (step === "start") {
    body = (
      <>
        <p className="text-sm text-main">When should that start?</p>
        <div className="flex flex-col gap-1.5">
          {START_OPTIONS.map((o) => (
            <Choice
              key={String(o.days)}
              selected={startDays === o.days}
              onClick={() => {
                setStartDays(o.days);
                next();
              }}
            >
              {o.label}
            </Choice>
          ))}
        </div>
      </>
    );
  } else {
    body = (
      <>
        <p className="text-sm text-main">Here's the plan:</p>
        <ul className="text-sm text-soft list-disc pl-5 flex flex-col gap-0.5">
          <li>
            {remindDays == null
              ? "No reminders."
              : `Reminders: ${reminderCadence(remindDays)}.`}
          </li>
          <li>
            {every
              ? `Adds ${what} to Today's goals ${lower(everyLabel)}, starting ${lower(startLabel)}.`
              : "Nothing gets added to Today's goals automatically."}
          </li>
        </ul>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onSave({ remindDays, auto: config || null })}
            className="button px-3 py-1 rounded text-sm cursor-pointer"
          >
            Save
          </button>
        </div>
      </>
    );
  }

  return (
    // a native modal dialog: floats in front of the page (no dimming or
    // blur behind it), keeps focus inside and closes on Escape (the cancel event)
    <dialog
      ref={dialogRef}
      aria-label={`Schedule ${project.name}`}
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      onClick={(e) => e.target === e.currentTarget && onCancel()}
      className="m-auto panel text-main border border-(--card-border) rounded-xl shadow-2xl p-0 w-[min(28rem,calc(100vw-2rem))] backdrop:bg-transparent"
    >
    <div className="p-5 flex flex-col gap-3">
      <p className="font-semibold text-main pr-6">Schedule “{project.name}”</p>
      <div className="flex items-center justify-between text-xs text-faint">
        <span>
          Step {index + 1} of {order.length}
        </span>
        <span className="flex gap-3">
          <button type="button" onClick={back} className="hover:text-main cursor-pointer">
            {index === 0 ? "Cancel" : "‹ Back"}
          </button>
          {step !== "review" && (
            <button type="button" onClick={onCancel} className="hover:text-main cursor-pointer">
              Close
            </button>
          )}
        </span>
      </div>
      {body}
    </div>
    </dialog>
  );
}
