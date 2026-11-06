import { usePrefs } from "../../providers/prefs";
import Toggle from "../ui/Toggle";
import Section from "./Section";

export default function CheckInsSection({ open, onToggle }) {
  const prefs = usePrefs();
  return (
    <Section
      title="Daily check-ins"
      desc="Optional check-ins in your Hub's stats bar."
      open={open}
      onToggle={onToggle}
    >
      <div className="flex items-center justify-between gap-4 pill rounded-lg px-4 py-3">
        <div>
          <p className="font-bold text-sm text-main">Mood check</p>
          <p className="text-xs text-soft">
            Pick how you're feeling today, from rough to great. Answers are
            kept for 60 days and sync to your account with your other
            settings.
          </p>
        </div>
        <Toggle
          on={prefs.moodCheck}
          onToggle={() => prefs.setPref("moodCheck", !prefs.moodCheck)}
          aria-label="Mood check"
        />
      </div>
      <div className="flex items-center justify-between gap-4 pill rounded-lg px-4 py-3">
        <div>
          <p className="font-bold text-sm text-main">Migraine check</p>
          <p className="text-xs text-soft">
            Note how much a migraine is affecting your day, plus any symptoms
            like nausea or light sensitivity. Answers are kept for 60 days and
            sync to your account with your other settings.
          </p>
        </div>
        <Toggle
          on={prefs.migraineCheck}
          onToggle={() => prefs.setPref("migraineCheck", !prefs.migraineCheck)}
          aria-label="Migraine check"
        />
      </div>
    </Section>
  );
}
