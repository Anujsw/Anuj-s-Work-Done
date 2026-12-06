import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "../../lib/theme";
import type { ThemeMode } from "../../types";

export function ThemeSwitcher({ compact = false }: { compact?: boolean }) {
  const { theme, setTheme } = useTheme();

  const options: Array<{ value: ThemeMode; label: string; icon: typeof Sun }> = [
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
    { value: "system", label: "System", icon: Monitor },
  ];

  if (compact) {
    const nextMap: Record<ThemeMode, ThemeMode> = {
      light: "dark",
      dark: "system",
      system: "light",
    };
    const CurrentIcon = options.find((o) => o.value === theme)?.icon || Monitor;
    return (
      <button
        type="button"
        onClick={() => setTheme(nextMap[theme])}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-ink-muted hover:border-border-strong hover:text-ink transition-all active:scale-95"
        title={`Theme: ${theme} (click to switch)`}
        aria-label={`Current theme ${theme}, click to cycle`}
      >
        <CurrentIcon className="h-3.5 w-3.5" />
        <span className="capitalize hidden sm:inline">{theme}</span>
      </button>
    );
  }

  return (
    <div
      className="inline-flex items-center rounded-lg border border-border bg-surface p-0.5"
      role="group"
      aria-label="Theme appearance"
    >
      {options.map((opt) => {
        const Icon = opt.icon;
        const active = theme === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => setTheme(opt.value)}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-all ${
              active
                ? "bg-surface-elevated text-ink shadow-sm border border-border/60"
                : "text-ink-muted hover:text-ink"
            }`}
            title={`${opt.label} theme`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

