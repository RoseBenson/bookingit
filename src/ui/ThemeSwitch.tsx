import { Icon } from "./Icon";
import { setTheme, usePrefs } from "./theme";

/** The always-visible Light / Dark switch: icon and word on each side, the current one lit. */
export default function ThemeSwitch() {
  const { theme } = usePrefs();
  return (
    <div className="theme-switch" role="group" aria-label="Colour theme">
      <button type="button" className={theme === "light" ? "on" : ""} aria-pressed={theme === "light"} onClick={() => setTheme("light")}><Icon name="sun" size={16} /><span>Light</span></button>
      <button type="button" className={theme === "dark" ? "on" : ""} aria-pressed={theme === "dark"} onClick={() => setTheme("dark")}><Icon name="moon" size={16} /><span>Dark</span></button>
    </div>
  );
}
