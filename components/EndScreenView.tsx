'use client';

import { Icon } from '@/components/Icon';
import { STORY_LEVELS } from '@/lib/levels';
import { THEMES } from '@/lib/themes';
import { RoomState } from '@/types/game';

interface EndScreenViewProps {
  room: RoomState;
  onReplay: () => void;
  onNextStoryLevel: () => void;
  onBackToLobby: () => void;
}

export function EndScreenView({
  room,
  onReplay,
  onNextStoryLevel,
  onBackToLobby,
}: EndScreenViewProps) {
  const theme = THEMES[room.theme];
  const won = room.phase === 'won';
  const failedCount = room.nodes.filter((n) => n.failed).length;
  const hasNextLevel =
    won && room.mode === 'story' && room.storyLevel < STORY_LEVELS.length;

  const stats = [
    {
      label: 'Tours tenus',
      value: `${room.turn} / ${room.maxTurns}`,
      icon: 'schedule',
    },
    {
      label: `${theme.failureLabel}s`,
      value: `${failedCount} / ${room.maxFailedNodes}`,
      icon: 'dangerous',
    },
    {
      label: 'Actions jouées',
      value: String(room.stats.actionsPlayed),
      icon: 'style',
    },
    {
      label: 'Surcharges réduites',
      value: String(room.stats.overloadReduced),
      icon: 'healing',
    },
    {
      label: 'Chocs bloqués',
      value: String(room.stats.shieldsBlocked),
      icon: 'shield',
    },
    {
      label: 'Cascades',
      value: String(room.stats.cascadesTriggered),
      icon: 'local_fire_department',
    },
  ];

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 pb-8">
      <section
        className="rounded-2xl border p-6 text-center"
        style={{
          backgroundColor: theme.colors.surfaceBg,
          borderColor: theme.colors.border,
        }}
      >
        <div
          className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl"
          style={{
            backgroundColor: won ? theme.colors.accentBg : theme.colors.nodeDangerBg,
            color: won ? theme.colors.accent : theme.colors.nodeDangerStroke,
          }}
        >
          <Icon name={won ? 'emoji_events' : 'gpp_bad'} size={32} filled />
        </div>

        <h1
          className="mt-3 text-2xl font-black tracking-tight"
          style={{ color: theme.colors.textPrimary }}
        >
          {won ? theme.victoryTitle : theme.defeatTitle}
        </h1>
        <p className="mt-1 text-sm" style={{ color: theme.colors.textSecondary }}>
          {won
            ? `Votre équipe a tenu ${room.maxTurns} tours avec succès.`
            : `${failedCount} ${theme.nodeUnitPlural} ont cédé simultanément au tour ${room.turn}.`}
        </p>

        {/* Quick Stats */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 text-left">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border p-3"
              style={{
                borderColor: theme.colors.border,
                backgroundColor: theme.colors.surfaceMuted,
              }}
            >
              <div className="flex items-center gap-1.5 text-xs" style={{ color: theme.colors.textSecondary }}>
                <Icon name={stat.icon} size={15} />
                <span>{stat.label}</span>
              </div>
              <div className="mt-1 text-lg font-extrabold" style={{ color: theme.colors.textPrimary }}>
                {stat.value}
              </div>
            </div>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex flex-col gap-2.5">
          {hasNextLevel && (
            <button
              type="button"
              onClick={onNextStoryLevel}
              className="flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-white"
              style={{ backgroundColor: theme.colors.accent }}
            >
              <span>Niveau suivant (Niv. {room.storyLevel + 1})</span>
              <Icon name="arrow_forward" size={18} />
            </button>
          )}

          <button
            type="button"
            onClick={onReplay}
            className="flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold"
            style={{
              backgroundColor: hasNextLevel ? theme.colors.surfaceMuted : theme.colors.accent,
              color: hasNextLevel ? theme.colors.textPrimary : '#ffffff',
            }}
          >
            <Icon name="replay" size={18} />
            <span>Rejouer</span>
          </button>

          <button
            type="button"
            onClick={onBackToLobby}
            className="flex w-full items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-semibold"
            style={{
              borderColor: theme.colors.border,
              color: theme.colors.textPrimary,
            }}
          >
            <Icon name="tune" size={17} />
            <span>Retour au salon</span>
          </button>
        </div>
      </section>
    </div>
  );
}
