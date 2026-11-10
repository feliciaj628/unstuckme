import { usePrefs } from "../../providers/prefs";
import { useCalm, calmFlag } from "../../providers/calm";
import Toggle from "../ui/Toggle";
import { playChime } from "../../utils/sound";
import { SettingsGroup, SettingRow } from "./SettingsGroup";

export default function CompletionPanel() {
  const prefs = usePrefs();
  const calm = useCalm();
  // calm's simpler rows already check off instantly, whatever this says
  const overridden = calmFlag(calm, "simpleRows");
  return (
    <SettingsGroup>
      <SettingRow
        title="Confirm before completing"
        desc={
          overridden
            ? "Calm mode's Simpler rows is on, so tasks check off instantly right now."
            : 'Show a "Mark done?" box when you check off a task.'
        }
        control={
          <Toggle
            on={prefs.confirmComplete}
            onToggle={() =>
              prefs.setPref("confirmComplete", !prefs.confirmComplete)
            }
            aria-label="Confirm before completing"
          />
        }
      />
      <SettingRow
        title="Confetti on completion"
        desc="Show confetti when completing tasks."
        control={
          <Toggle
            on={prefs.confetti}
            onToggle={() => prefs.setPref("confetti", !prefs.confetti)}
            aria-label="Confetti on completion"
          />
        }
      />
      <SettingRow
        title="Chime on completion"
        desc="Play a soft chime when you finish something. Works with confetti off too."
        control={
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
        }
      />
      <SettingRow
        title="Stack repeated tasks"
        desc={`Checking a task off logs it once. With this on, a task you finished today shows a +1 to log it again ("Drink water ×3"), and timed tasks can run extra sessions. Rounds you've already logged are kept either way.`}
        control={
          <Toggle
            on={prefs.stacking}
            onToggle={() => prefs.setPref("stacking", !prefs.stacking)}
            aria-label="Stack repeated tasks"
          />
        }
      />
    </SettingsGroup>
  );
}
