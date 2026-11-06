import { CALM_OPTIONS } from "../../lib/themes";
import { useCalm, calmFlag } from "../../providers/calm";
import Toggle from "../ui/Toggle";
import Section from "./Section";

export default function CalmSection({ open, onToggle }) {
  const calm = useCalm();
  return (
    <Section
      title="Calm mode"
      desc="A quieter, simpler app: fewer things on screen, less motion."
      open={open}
      onToggle={onToggle}
    >
      <div className="flex items-center justify-between pill rounded-lg px-4 py-3 mb-3">
        <div>
          <p className="font-bold text-sm text-main">Calm mode</p>
          <p className="text-xs text-soft">
            Everything below turns on at once. Toggle options to fine-tune. My
            Hub keeps a separate layout for Calm Mode: turn it on, then use
            Customize on My Hub.
          </p>
        </div>
        <Toggle
          on={calm.on}
          onToggle={() => calm.setOn(!calm.on)}
          aria-label="Calm mode"
        />
      </div>

      {calm.on && (
        <div className="flex flex-col gap-2">
          {CALM_OPTIONS.map((opt) => (
            <div
              key={opt.id}
              className="flex items-center justify-between px-4 py-2"
            >
              <div>
                <p className="text-sm text-main">{opt.label}</p>
                <p className="text-xs text-soft">{opt.desc}</p>
              </div>
              <Toggle
                on={calmFlag(calm, opt.id)}
                onToggle={() => calm.setOption(opt.id, !calmFlag(calm, opt.id))}
                aria-label={opt.label}
              />
            </div>
          ))}
        </div>
      )}
    </Section>
  );
}
