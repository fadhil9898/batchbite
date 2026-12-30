import { setTheme, useTheme } from "../lib/theme";
import Icon from "./Icon";

const THEMES = [
  [
    "light",
    "Siang",
    "M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5",
  ],
  ["dark", "Malam", "M20 14.5A8.5 8.5 0 119.5 4a7 7 0 0010.5 10.5z"],
  ["", "Auto", "M3 5h18v11H3zM9 20h6M12 16v4"],
];

export default function ThemeSwitch({ showLabels = false }) {
  const theme = useTheme();
  return (
    <div className="theme-switch" role="group" aria-label="Mode tampilan">
      {THEMES.map(([value, label, icon]) => (
        <button
          key={label}
          type="button"
          aria-pressed={theme === value}
          aria-label={label}
          title={label}
          onClick={() => setTheme(value)}
        >
          <Icon path={icon} />
          {showLabels && label}
        </button>
      ))}
    </div>
  );
}
