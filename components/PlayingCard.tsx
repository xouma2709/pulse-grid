'use client';

import { Icon } from '@/components/Icon';
import { THEMES } from '@/lib/themes';
import { Card, CardType, ThemeId } from '@/types/game';

interface PlayingCardProps {
  card: Card;
  themeId: ThemeId;
  selected?: boolean;
  disabled?: boolean;
  highlighted?: boolean;
  fanIndex?: number; // 0, 1, 2 for subtle tabletop fan tilt
  onClick?: () => void;
}

const CARD_SUIT_STYLES: Record<
  CardType,
  {
    badge: string;
    suitLabel: string;
    headerBg: string;
    border: string;
    cardBg: string;
    iconBg: string;
    textColor: string;
  }
> = {
  repair: {
    badge: '-2',
    suitLabel: 'SOIN',
    headerBg: '#0f766e',
    border: '#0f766e',
    cardBg: '#f0fdfa',
    iconBg: '#ccfbf1',
    textColor: '#134e4a',
  },
  mobile: {
    badge: '-1',
    suitLabel: 'SAUT',
    headerBg: '#4338ca',
    border: '#4338ca',
    cardBg: '#eef2ff',
    iconBg: '#e0e7ff',
    textColor: '#312e81',
  },
  transfer: {
    badge: '1→',
    suitLabel: 'FLUX',
    headerBg: '#b45309',
    border: '#b45309',
    cardBg: '#fffbeb',
    iconBg: '#fef3c7',
    textColor: '#78350f',
  },
  shield: {
    badge: '0',
    suitLabel: 'BLOC',
    headerBg: '#0369a1',
    border: '#0369a1',
    cardBg: '#f0f9ff',
    iconBg: '#e0f2fe',
    textColor: '#0c4a6e',
  },
};

export function PlayingCard({
  card,
  themeId,
  selected = false,
  disabled = false,
  highlighted = false,
  fanIndex = 1,
  onClick,
}: PlayingCardProps) {
  const theme = THEMES[themeId];
  const copy = theme.cards[card.type];
  const suit = CARD_SUIT_STYLES[card.type];

  const fanRotate =
    selected ? '0deg' : fanIndex === 0 ? '-2deg' : fanIndex === 2 ? '2deg' : '0deg';
  const fanShiftY = selected ? '-10px' : fanIndex === 1 ? '-2px' : '2px';

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="group relative flex flex-col justify-between rounded-2xl border-2 p-1.5 text-left transition-all duration-200 select-none disabled:opacity-40 disabled:cursor-not-allowed"
      style={{
        backgroundColor: '#ffffff',
        borderColor: selected || highlighted ? suit.border : '#d4d4d8',
        boxShadow: selected
          ? `0 12px 20px -6px ${suit.headerBg}55, 0 0 0 2px ${suit.headerBg}`
          : highlighted
            ? `0 6px 14px -4px ${suit.headerBg}40`
            : '0 3px 8px -2px rgba(0, 0, 0, 0.12)',
        transform: `translateY(${fanShiftY}) rotate(${fanRotate}) ${selected ? 'scale(1.03)' : 'scale(1)'}`,
        minHeight: '146px',
      }}
    >
      {/* Inner tabletop card frame */}
      <div
        className="flex h-full w-full flex-col justify-between rounded-xl border p-2"
        style={{
          backgroundColor: suit.cardBg,
          borderColor: `${suit.border}33`,
        }}
      >
        {/* Top corner index (like a real playing card) */}
        <div className="flex items-start justify-between gap-1">
          <div className="flex flex-col items-center leading-none">
            <span
              className="rounded-md px-1.5 py-0.5 font-mono text-xs font-black text-white"
              style={{ backgroundColor: suit.headerBg }}
            >
              {suit.badge}
            </span>
            <span
              className="mt-0.5 text-[9px] font-extrabold tracking-wider"
              style={{ color: suit.textColor }}
            >
              {suit.suitLabel}
            </span>
          </div>

          {selected && (
            <span
              className="inline-flex h-5 w-5 items-center justify-center rounded-full text-white"
              style={{ backgroundColor: suit.headerBg }}
            >
              <Icon name="check" size={13} />
            </span>
          )}
        </div>

        {/* Center medallion artwork */}
        <div className="my-1.5 flex justify-center">
          <span
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border-2 shadow-inner"
            style={{
              backgroundColor: suit.iconBg,
              borderColor: `${suit.border}55`,
              color: suit.headerBg,
            }}
          >
            <Icon name={copy.icon} size={24} />
          </span>
        </div>

        {/* Bottom title & crisp effect */}
        <div className="text-center">
          <div
            className="text-xs font-extrabold leading-tight"
            style={{ color: suit.textColor }}
          >
            {copy.name}
          </div>
          <div
            className="mt-0.5 text-[10px] font-medium leading-tight opacity-85"
            style={{ color: suit.textColor }}
          >
            {copy.shortDesc}
          </div>
        </div>
      </div>
    </button>
  );
}
