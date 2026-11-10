import { usePrefs } from "../../providers/prefs";
import Toggle from "../ui/Toggle";
import Section from "./Section";
import { SettingsGroup, SettingRow } from "./SettingsGroup";

export default function CheckInsSection({ open, onToggle }) {
  const prefs = usePrefs();
  return (
    <Section
      title="Daily check-ins"
      icon="checkins"
      open={open}
      onToggle={onToggle}
    >
      <p className="text-xs text-soft mb-3">
        Answers are kept for 60 days and sync to your account with your other
        settings.
      </p>
      <SettingsGroup>
        <SettingRow
          title="Mood check"
          desc="Pick how you're feeling today, from rough to great."
          control={
            <Toggle
              on={prefs.moodCheck}
              onToggle={() => prefs.setPref("moodCheck", !prefs.moodCheck)}
              aria-label="Mood check"
            />
          }
        />
        <SettingRow
          title="Migraine check"
          desc="How much a migraine is affecting your day, plus symptoms like nausea or light sensitivity."
          control={
            <Toggle
              on={prefs.migraineCheck}
              onToggle={() =>
                prefs.setPref("migraineCheck", !prefs.migraineCheck)
              }
              aria-label="Migraine check"
            />
          }
        />
      </SettingsGroup>
    </Section>
  );
}
