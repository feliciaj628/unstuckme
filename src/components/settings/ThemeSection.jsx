import Section from "./Section";
import ColorPicker from "./ColorPicker";

// your themes: intensity, the packs you have, and Browse more
export default function ThemeSection({ open, onToggle }) {
  return (
    <Section title="Theme" icon="theme" open={open} onToggle={onToggle}>
      <ColorPicker />
    </Section>
  );
}
