// components/ThemeToggle.tsx
import React from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { ThemePreference, useTheme } from '../src/context/ThemeContext';

interface ThemeToggleProps {
  /**
   * - `segmented`: Full 3-option bar with labels (Light / Dark / System) for sidebars, drawers, and settings.
   * - `compact`: Compact 3-icon bar (Light / Dark / System) for headers and toolbars.
   * - `icon`: Single quick-toggle button (Light <-> Dark) for tight mobile headers.
   */
  variant?: 'segmented' | 'compact' | 'icon';
  className?: string;
}

const OPTIONS: Array<{
  value: ThemePreference;
  label: string;
  Icon: React.ElementType;
}> = [
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
  { value: 'system', label: 'System', Icon: Monitor },
];

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  variant = 'segmented',
  className = '',
}) => {
  const { theme, resolvedTheme, setTheme, toggleLightDark } = useTheme();

  if (variant === 'icon') {
    const isDark = resolvedTheme === 'dark';
    return (
      <button
        type="button"
        data-dither="off"
        onClick={toggleLightDark}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        title={isDark ? 'Switch to Light Mode (Daylight)' : 'Switch to Dark Mode'}
        className={`inline-flex items-center justify-center min-h-[40px] min-w-[40px] p-2 rounded-xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 dark:focus-visible:ring-purple-400 bg-white text-slate-800 border-slate-300 hover:bg-slate-100 hover:text-slate-950 dark:bg-white/5 dark:text-slate-200 dark:border-white/10 dark:hover:bg-white/10 dark:hover:text-white ${className}`}
      >
        {isDark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
      </button>
    );
  }

  if (variant === 'compact') {
    return (
      <div
        role="group"
        aria-label="Appearance theme"
        data-dither-scope="off"
        className={`inline-flex items-center p-1 rounded-xl border bg-slate-100 border-slate-300 dark:bg-white/5 dark:border-white/15 shrink-0 ${className}`}
      >
        {OPTIONS.map(({ value, label, Icon }) => {
          const active = theme === value;
          return (
            <button
              key={value}
              type="button"
              data-dither="off"
              onClick={() => setTheme(value)}
              aria-pressed={active}
              aria-label={`${label} theme`}
              title={`${label} theme`}
              className={`inline-flex items-center justify-center min-w-[32px] min-h-[32px] px-2 rounded-lg text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 dark:focus-visible:ring-purple-400 ${
                active
                  ? 'bg-white text-slate-950 shadow-sm ring-1 ring-slate-200 dark:bg-purple-600 dark:text-white dark:ring-purple-400/40'
                  : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <Icon size={14} aria-hidden="true" />
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label="Appearance theme"
      data-dither-scope="off"
      className={`grid grid-cols-3 gap-1 p-1 rounded-xl border bg-slate-100 border-slate-200 dark:bg-white/5 dark:border-white/10 ${className}`}
    >
      {OPTIONS.map(({ value, label, Icon }) => {
        const active = theme === value;
        return (
          <button
            key={value}
            type="button"
            data-dither="off"
            onClick={() => setTheme(value)}
            aria-pressed={active}
            className={`inline-flex items-center justify-center gap-1.5 min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 dark:focus-visible:ring-purple-400 ${
              active
                ? 'bg-white text-slate-950 shadow-sm ring-1 ring-slate-300/80 dark:bg-purple-600 dark:text-white dark:ring-purple-400/40'
                : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <Icon size={14} aria-hidden="true" className="shrink-0" />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
};

export default ThemeToggle;
