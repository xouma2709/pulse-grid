'use client';

import { Icon } from '@/components/Icon';
import { THEME_LIST, THEMES } from '@/lib/themes';
import { ThemeId } from '@/types/game';

interface ThemePickerProps {
  value: ThemeId;
  onChange: (theme: ThemeId) => void;
  compact?: boolean;
}

export function ThemePicker({ value, onChange, compact = false }: ThemePickerProps) {
  const active = THEMES[value];

  if (compact) {
    return (
      <div className="grid grid-cols-2 gap-2">
        {THEME_LIST.map((theme) => {
          const isSelected = theme.id === value;
          return (
            <button
              key={theme.id}
              type="button"
              onClick={() => onChange(theme.id)}
              className="flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors"
              style={{
                backgroundColor: isSelected ? theme.colors.accentBg : theme.colors.surfaceBg,
                borderColor: isSelected ? theme.colors.accent : active.colors.border,
                color: isSelected ? theme.colors.accentText : active.colors.textPrimary,
              }}
            >
              <Icon name={theme.icon} size={18} />
              <span className="truncate">{theme.name}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2.5">
      {THEME_LIST.map((theme) => {
        const isSelected = theme.id === value;
        return (
          <button
            key={theme.id}
            type="button"
            onClick={() => onChange(theme.id)}
            className="flex flex-col gap-1 rounded-2xl border p-3 text-left transition-all"
            style={{
              backgroundColor: isSelected ? theme.colors.accentBg : active.colors.surfaceBg,
              borderColor: isSelected ? theme.colors.accent : active.colors.border,
              color: isSelected ? theme.colors.accentText : active.colors.textPrimary,
            }}
          >
            <div className="flex items-center justify-between">
              <span
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg"
                style={{
                  backgroundColor: isSelected ? theme.colors.accent : theme.colors.surfaceMuted,
                  color: isSelected ? '#ffffff' : theme.colors.textPrimary,
                }}
              >
                <Icon name={theme.icon} size={18} />
              </span>
              {isSelected && <Icon name="check_circle" size={18} filled />}
            </div>
            <div className="mt-1 text-sm font-semibold leading-tight">{theme.name}</div>
            <div
              className="text-xs leading-snug"
              style={{
                color: isSelected ? theme.colors.accentText : active.colors.textSecondary,
              }}
            >
              {theme.subtitle}
            </div>
          </button>
        );
      })}
    </div>
  );
}
