import { usePrefs } from "../../providers/prefs";
import { useCalm, calmFlag } from "../../providers/calm";
import Toggle from "../ui/Toggle";
import { playChime } from "../../utils/sound";

export default function CompletionPanel() {
  const prefs = usePrefs();
  const calm = useCalm();
  // calm's simpler rows already check off instantly, whatever this says
  const overridden = calmFlag(calm, "simpleRows");
  return (
    <>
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
      <div className="flex items-center justify-between gap-4 pill rounded-lg px-4 py-3">
        <div>
          <p className="font-bold text-sm text-main">Confetti on completion</p>
          <p className="text-xs text-soft">
            Show confetti when completing tasks.
          </p>
        </div>
        <Toggle
          on={prefs.confetti}
          onToggle={() => prefs.setPref("confetti", !prefs.confetti)}
          aria-label="Confetti on completion"
        />
      </div>
      <div className="flex items-center justify-between gap-4 pill rounded-lg px-4 py-3">
        <div>
          <p className="font-bold text-sm text-main">Chime on completion</p>
          <p className="text-xs text-soft">
            Play a soft chime when you finish something. Works with confetti
            off too.
          </p>
        </div>
        <Toggle
          on={prefs.completionChime}
          onToggle={() => {
            const next = !prefs.completionChime;
            prefs.setPref("completionChime", next);
            // preview it when switching on
            if (next) playChime();
          }}
          aria-label="Chime on completion"
        />
      </div>
      <div className="flex items-center justify-between gap-4 pill rounded-lg px-4 py-3">
        <div>
          <p className="font-bold text-sm text-main">Stack repeated tasks</p>
          <p className="text-xs text-soft">
            Checking a task off logs it once. With this on, a task you
            finished today shows a +1 to log it again ("Drink water ×3"), and
            timed tasks can run extra sessions. Rounds you've already logged
            are kept either way.
          </p>
        </div>
        <Toggle
          on={prefs.stacking}
          onToggle={() => prefs.setPref("stacking", !prefs.stacking)}
          aria-label="Stack repeated tasks"
        />
      </div>
    </>
  );
}
