import { useEffect } from "react";
import { loadAllFontPreviews } from "../../lib/themes";
import Section from "./Section";
import FontPicker from "./FontPicker";

export default function FontsSection({ open, onToggle }) {
  // the cards preview every font; fetch them only once the section opens
  // (the picker is rendered while collapsed, for the expand animation)
  useEffect(() => {
    if (open) loadAllFontPreviews();
  }, [open]);

  return (
    <Section title="Fonts" icon="fonts" open={open} onToggle={onToggle}>
      <FontPicker />
    </Section>
  );
}
