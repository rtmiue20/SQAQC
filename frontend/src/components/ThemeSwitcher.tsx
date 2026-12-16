import React from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { ThemeMode } from '../hooks/useTheme';

interface ThemeSwitcherProps {
  themeMode: ThemeMode;
  resolvedTheme: 'light' | 'dark';
  onChange: (mode: ThemeMode) => void;
}

const THEME_OPTIONS: {
  id: ThemeMode;
  label: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'light', label: 'Sáng', icon: Sun },
  { id: 'dark', label: 'Tối', icon: Moon },
  { id: 'system', label: 'System', icon: Monitor },
];

export const ThemeSwitcher: React.FC<ThemeSwitcherProps> = ({
  themeMode,
  resolvedTheme,
  onChange,
}) => {
  const statusHint =
    themeMode === 'system'
      ? resolvedTheme === 'dark'
        ? 'Theo máy (Tối)'
        : 'Theo máy (Sáng)'
      : themeMode === 'dark'
        ? 'Ban đêm'
        : 'Ban ngày';

  return (
    <div className="lotus-theme-box rounded-xl bg-[#F9FAFB] px-3 py-2.5 dark:bg-[#1E1E1E]">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-[11.5px] font-semibold text-[#374151] dark:text-[#E5E5E5]">
          Ánh sáng
        </span>
        <span className="rounded-full bg-[#F3ECFF] px-2 py-0.5 text-[10px] font-semibold text-[#6D28D9] dark:bg-[#2A2A2A] dark:text-[#D4D4D8]">
          {statusHint}
        </span>
      </div>

      <div
        role="radiogroup"
        aria-label="Chế độ ánh sáng"
        className="grid grid-cols-3 gap-1 rounded-xl bg-[#ECEBF0]/75 p-1 dark:bg-[#141414]"
      >
        {THEME_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const active = themeMode === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(opt.id)}
              className={`inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium transition ${
                active
                  ? 'bg-white font-semibold text-[#6D28D9] shadow-sm dark:bg-[#2C2C2C] dark:text-white'
                  : 'text-[#6B7280] hover:text-[#111827] dark:text-[#8E8E93] dark:hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const CompactThemeButton: React.FC<ThemeSwitcherProps> = ({
  themeMode,
  onChange,
}) => {
  const nextMap: Record<ThemeMode, ThemeMode> = {
    light: 'dark',
    dark: 'system',
    system: 'light',
  };

  const titleMap: Record<ThemeMode, string> = {
    light: 'Ánh sáng: Sáng (bấm để chuyển sang Tối)',
    dark: 'Ánh sáng: Tối (bấm để chuyển sang System)',
    system: 'Ánh sáng: Theo máy / System (bấm để chuyển sang Sáng)',
  };

  const Icon = themeMode === 'dark' ? Moon : themeMode === 'light' ? Sun : Monitor;

  return (
    <button
      type="button"
      onClick={() => onChange(nextMap[themeMode])}
      title={titleMap[themeMode]}
      aria-label={titleMap[themeMode]}
      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white text-[#374151] shadow-sm transition hover:border-[#7C3AED] hover:bg-[#F5F3FF] hover:text-[#6D28D9] dark:border-[#2C2C2C] dark:bg-[#1B1B1B] dark:text-[#E5E5E5] dark:hover:border-[#404040] dark:hover:bg-[#262626] dark:hover:text-white"
    >
      <Icon className="h-4 w-4" />
    </button>
  );
};
