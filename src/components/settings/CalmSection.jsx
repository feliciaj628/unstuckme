import { CALM_OPTIONS } from "../../lib/themes";
import { useCalm } from "../../providers/calm";
import Toggle from "../ui/Toggle";
import Section from "./Section";
import { SettingsGroup, SettingRow } from "./SettingsGroup";

export default function CalmSection({ open, onToggle }) {
  const calm = useCalm();
  return (
    <Section title="Calm mode" icon="calm" open={open} onToggle={onToggle}>
      <p className="text-xs text-soft mb-3">
        Pick what Calm mode changes. Turn it on or off with the switch in the
        top right. My Hub keeps a separate layout for Calm mode: turn it on,
        then use Customize on My Hub.
      </p>

      {/* options stay editable while calm mode is off: each switch shows
          what turns on with it (unset defaults to on), not what's active */}
      <SettingsGroup>
        {CALM_OPTIONS.map((opt) => {
          const picked = calm.options?.[opt.id] !== false;
          return (
            <SettingRow
              key={opt.id}
              title={opt.label}
              desc={opt.desc}
              control={
                <Toggle
                  on={picked}
                  onToggle={() => calm.setOption(opt.id, !picked)}
                  aria-label={opt.label}
                />
              }
            />
          );
        })}
      </SettingsGroup>
    </Section>
  );
}
