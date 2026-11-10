import { THEMES, VARIANTS, FONTS, TEXT_SIZES } from "../../lib/themes";
import DrillSection from "./DrillSection";
import ColorPicker from "./ColorPicker";
import FontPicker from "./FontPicker";

const nameOf = (list, id, key = "name") => list.find((x) => x.id === id)?.[key];
const joined = (...parts) => parts.filter(Boolean).join(" · ");

// colors + fonts as two sub-pages of one section
export default function ThemeSection({ open, onToggle }) {
  // what's chosen now, read from <html> (the pickers write it there)
  const d = document.documentElement.dataset;
  const views = [
    {
      id: "colors",
      title: "Colors",
      icon: (
        <>
          <path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.9 1.8-1.9 0-.5-.2-.9-.5-1.3-.3-.3-.5-.8-.5-1.3 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4c0-4.3-4-7.7-9-7.7z" />
          <circle cx="7.5" cy="11" r="1" />
          <circle cx="10.5" cy="7" r="1" />
          <circle cx="15" cy="7.5" r="1" />
        </>
      ),
      summary: joined(nameOf(THEMES, d.theme), nameOf(VARIANTS, d.variant)),
      render: () => <ColorPicker />,
    },
    {
      id: "fonts",
      title: "Fonts",
      icon: (
        <path d="M4 19l5-14 5 14M5.8 14h6.4M16 12.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM18.5 12v7" />
      ),
      summary: joined(
        nameOf(FONTS, d.font),
        nameOf(TEXT_SIZES, d.textSize, "label"),
      ),
      render: () => <FontPicker />,
    },
  ];

  return (
    <DrillSection
      title="Theme"
      icon="theme"
      open={open}
      onToggle={onToggle}
      views={views}
    />
  );
}
