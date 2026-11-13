import { useState } from "react";
import { applyTheme } from "../lib/themes";

// the theme + intensity picked right now (read from <html>, which
// applyTheme writes), and a setter that applies and remembers both
export function useThemeChoice() {
  const [theme, setTheme] = useState(
    () => document.documentElement.dataset.theme || "frost",
  );
  const [variant, setVariant] = useState(
    () => document.documentElement.dataset.variant || "balanced",
  );
  const pick = (themeId, variantId = variant) => {
    setTheme(themeId);
    setVariant(variantId);
    applyTheme(themeId, variantId);
  };
  return { theme, variant, pick };
}
